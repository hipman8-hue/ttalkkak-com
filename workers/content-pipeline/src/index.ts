import { sources, type Source } from './config/sources';
import { fetchRSS, type FetchedArticle } from './fetchers/rss';
import { fetchArxiv, type ArxivArticle } from './fetchers/arxiv';
import { fetchHuggingFace } from './fetchers/huggingface';
import { dedup, saveHashes } from './processors/dedup';
import { summarizeBatch, type SummarizedArticle } from './processors/ai-summarizer';
import { processBatch } from './processors/quality-scorer';

export interface Env {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_KEY: string;
  GEMINI_API_KEY: string;
  CF_DEPLOY_HOOK?: string;
}

export default {
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runPipeline(env));
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/run' && request.method === 'POST') {
      // Manual trigger endpoint
      const result = await runPipeline(env);
      return new Response(JSON.stringify(result, null, 2), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok', sources: sources.length }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response('딸깍 Content Pipeline', { status: 200 });
  },
};

async function runPipeline(env: Env) {
  const startTime = Date.now();
  const stats = {
    fetched: 0,
    afterDedup: 0,
    summarized: 0,
    published: 0,
    held: 0,
    errors: [] as string[],
    duration: 0,
  };

  console.log(`[Pipeline] Starting content pipeline at ${new Date().toISOString()}`);

  // Step 1: Fetch from all sources with retry
  const allArticles: FetchedArticle[] = [];
  const sourcesMap = new Map<string, Source>();
  sources.forEach((s) => sourcesMap.set(s.id, s));

  const fetchResults = await Promise.allSettled(
    sources.map((source) => fetchWithRetry(source, 3)),
  );

  for (let i = 0; i < fetchResults.length; i++) {
    const result = fetchResults[i];
    const source = sources[i];

    if (result.status === 'fulfilled') {
      allArticles.push(...result.value);
      console.log(`[Fetch] ${source.name}: ${result.value.length} articles`);
    } else {
      stats.errors.push(`${source.name}: ${result.reason}`);
      console.error(`[Fetch] ${source.name} failed:`, result.reason);
    }
  }

  stats.fetched = allArticles.length;
  console.log(`[Pipeline] Total fetched: ${stats.fetched}`);

  if (allArticles.length === 0) {
    stats.duration = Date.now() - startTime;
    console.log('[Pipeline] No articles fetched. Exiting.');
    return stats;
  }

  // Step 2: Dedup
  const newArticles = await dedup(allArticles, env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);
  stats.afterDedup = newArticles.length;
  console.log(`[Pipeline] After dedup: ${stats.afterDedup} new articles`);

  if (newArticles.length === 0) {
    stats.duration = Date.now() - startTime;
    console.log('[Pipeline] No new articles. Exiting.');
    return stats;
  }

  // Step 3: AI Summarization (batch with concurrency 3)
  const summarized = await summarizeBatch(newArticles, env.GEMINI_API_KEY, 3);
  stats.summarized = summarized.length;
  console.log(`[Pipeline] Summarized: ${stats.summarized}`);

  // Step 4: Quality gate + publish decision
  const decisions = processBatch(summarized, sourcesMap);

  // Step 5: Save to Supabase
  for (const decision of decisions) {
    try {
      await saveArticle(decision.article, decision.shouldPublish, env);
      if (decision.shouldPublish) {
        stats.published++;
      } else {
        stats.held++;
      }
    } catch (error) {
      stats.errors.push(`Save failed for "${decision.article.title}": ${error}`);
    }
  }

  // Step 6: Save content hashes
  await saveHashes(newArticles, env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);

  // Step 7: Trigger SSG rebuild (if new published articles exist)
  if (stats.published > 0 && env.CF_DEPLOY_HOOK) {
    try {
      await fetch(env.CF_DEPLOY_HOOK, { method: 'POST' });
      console.log('[Pipeline] Deploy hook triggered');
    } catch (error) {
      console.error('[Pipeline] Deploy hook failed:', error);
    }
  }

  stats.duration = Date.now() - startTime;
  console.log(`[Pipeline] Complete: ${stats.published} published, ${stats.held} held, ${stats.errors.length} errors in ${stats.duration}ms`);

  return stats;
}

async function fetchWithRetry(source: Source, maxRetries: number): Promise<FetchedArticle[]> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      switch (source.id) {
        case 'arxiv-ai':
          return await fetchArxiv(source);
        case 'huggingface-papers':
          return await fetchHuggingFace(source);
        default:
          return await fetchRSS(source);
      }
    } catch (error) {
      if (attempt === maxRetries) throw error;
      console.warn(`[Retry] ${source.name} attempt ${attempt}/${maxRetries} failed, retrying...`);
      await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
    }
  }
  return [];
}

async function saveArticle(
  article: SummarizedArticle,
  isPublished: boolean,
  env: Env,
): Promise<void> {
  const row = {
    source_name: article.source,
    title: article.title,
    summary_ko: article.summaryKo || null,
    summary_en: article.summaryEn || null,
    category: article.category,
    tags: article.tags,
    quality_score: article.qualityScore,
    difficulty: article.difficulty,
    original_url: article.url,
    license: (article as ArxivArticle).license || null,
    is_published: isPublished,
    created_at: article.publishedAt,
  };

  const response = await fetch(`${env.SUPABASE_URL}/rest/v1/articles`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=ignore-duplicates',
    },
    body: JSON.stringify(row),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Supabase insert failed: ${response.status} ${text}`);
  }
}
