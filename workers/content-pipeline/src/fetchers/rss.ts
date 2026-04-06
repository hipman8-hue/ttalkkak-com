import type { Source } from '../config/sources';

export interface FetchedArticle {
  title: string;
  url: string;
  description: string;
  source: string;
  sourceId: string;
  sourceTrustGrade: string;
  category: string;
  publishedAt: string;
}

export async function fetchRSS(source: Source): Promise<FetchedArticle[]> {
  try {
    const response = await fetch(source.url, {
      headers: { 'User-Agent': 'ttalkkak-bot/1.0 (+https://ttalkkak.com)' },
    });

    if (!response.ok) {
      console.error(`RSS fetch failed for ${source.name}: ${response.status}`);
      return [];
    }

    const xml = await response.text();
    return parseRSSXml(xml, source);
  } catch (error) {
    console.error(`RSS fetch error for ${source.name}:`, error);
    return [];
  }
}

function parseRSSXml(xml: string, source: Source): FetchedArticle[] {
  const articles: FetchedArticle[] = [];

  // Extract <item> or <entry> blocks
  const itemRegex = /<item[\s>]([\s\S]*?)<\/item>|<entry[\s>]([\s\S]*?)<\/entry>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null) {
    const content = match[1] || match[2];
    if (!content) continue;

    const title = extractTag(content, 'title');
    const link = extractLink(content);
    const description = extractTag(content, 'description') || extractTag(content, 'summary') || '';
    const pubDate = extractTag(content, 'pubDate') || extractTag(content, 'published') || extractTag(content, 'updated') || '';

    if (!title || !link) continue;

    articles.push({
      title: stripHtml(title).trim(),
      url: link.trim(),
      description: stripHtml(description).slice(0, 500),
      source: source.name,
      sourceId: source.id,
      sourceTrustGrade: source.trustGrade,
      category: source.category,
      publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
    });
  }

  return articles;
}

function extractTag(content: string, tag: string): string {
  // Handle CDATA
  const cdataRegex = new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></${tag}>`, 'i');
  const cdataMatch = cdataRegex.exec(content);
  if (cdataMatch) return cdataMatch[1];

  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
  const match = regex.exec(content);
  return match ? match[1] : '';
}

function extractLink(content: string): string {
  // Try <link> tag content
  const linkContent = extractTag(content, 'link');
  if (linkContent && linkContent.startsWith('http')) return linkContent;

  // Try <link href="..."> (Atom style)
  const hrefRegex = /<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i;
  const hrefMatch = hrefRegex.exec(content);
  if (hrefMatch) return hrefMatch[1];

  // Try <guid> as fallback
  const guid = extractTag(content, 'guid');
  if (guid && guid.startsWith('http')) return guid;

  return '';
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ');
}
