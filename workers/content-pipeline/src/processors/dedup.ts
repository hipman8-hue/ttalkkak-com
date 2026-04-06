import type { FetchedArticle } from '../fetchers/rss';

export async function hashUrl(url: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(url.toLowerCase().trim());
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function dedup(
  articles: FetchedArticle[],
  supabaseUrl: string,
  supabaseKey: string,
): Promise<FetchedArticle[]> {
  if (articles.length === 0) return [];

  // Compute hashes for all articles
  const hashes = await Promise.all(
    articles.map(async (article) => ({
      article,
      hash: await hashUrl(article.url),
    })),
  );

  // Check existing hashes in Supabase
  const hashValues = hashes.map((h) => h.hash);

  const response = await fetch(
    `${supabaseUrl}/rest/v1/content_hashes?url_hash=in.(${hashValues.map((h) => `"${h}"`).join(',')})&select=url_hash`,
    {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
    },
  );

  const existingHashes = new Set<string>();
  if (response.ok) {
    const existing: { url_hash: string }[] = await response.json();
    existing.forEach((h) => existingHashes.add(h.url_hash));
  }

  // Filter out duplicates
  const newArticles = hashes
    .filter((h) => !existingHashes.has(h.hash))
    .map((h) => h.article);

  // Title similarity dedup within batch (cosine > 0.85 threshold)
  return dedupByTitle(newArticles);
}

function dedupByTitle(articles: FetchedArticle[]): FetchedArticle[] {
  const result: FetchedArticle[] = [];

  for (const article of articles) {
    const isDuplicate = result.some(
      (existing) => titleSimilarity(existing.title, article.title) > 0.85,
    );

    if (!isDuplicate) {
      result.push(article);
    }
  }

  return result;
}

function titleSimilarity(a: string, b: string): number {
  const wordsA = new Set(a.toLowerCase().split(/\s+/));
  const wordsB = new Set(b.toLowerCase().split(/\s+/));

  if (wordsA.size === 0 || wordsB.size === 0) return 0;

  let intersection = 0;
  for (const word of wordsA) {
    if (wordsB.has(word)) intersection++;
  }

  // Jaccard similarity as approximation
  const union = wordsA.size + wordsB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

export async function saveHashes(
  articles: FetchedArticle[],
  supabaseUrl: string,
  supabaseKey: string,
): Promise<void> {
  if (articles.length === 0) return;

  const rows = await Promise.all(
    articles.map(async (article) => ({
      url_hash: await hashUrl(article.url),
      source: article.sourceId,
      original_url: article.url,
      fetched_at: new Date().toISOString(),
    })),
  );

  await fetch(`${supabaseUrl}/rest/v1/content_hashes`, {
    method: 'POST',
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=ignore-duplicates',
    },
    body: JSON.stringify(rows),
  });
}
