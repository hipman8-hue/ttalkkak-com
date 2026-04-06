import type { Source } from '../config/sources';
import type { FetchedArticle } from './rss';

// ArXiv license types and whether they allow commercial AI summarization
const SUMMARY_ALLOWED_LICENSES = new Set([
  'http://creativecommons.org/licenses/by/4.0/',
  'http://creativecommons.org/licenses/by-sa/4.0/',
  'http://creativecommons.org/licenses/by/3.0/',
]);

export interface ArxivArticle extends FetchedArticle {
  license: string;
  canSummarize: boolean;
  authors: string;
  arxivId: string;
}

export async function fetchArxiv(source: Source): Promise<ArxivArticle[]> {
  try {
    const response = await fetch(source.url, {
      headers: { 'User-Agent': 'ttalkkak-bot/1.0 (+https://ttalkkak.com)' },
    });

    if (!response.ok) {
      console.error(`ArXiv fetch failed: ${response.status}`);
      return [];
    }

    const xml = await response.text();
    return parseArxivXml(xml, source);
  } catch (error) {
    console.error('ArXiv fetch error:', error);
    return [];
  }
}

function parseArxivXml(xml: string, source: Source): ArxivArticle[] {
  const articles: ArxivArticle[] = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/gi;
  let match: RegExpExecArray | null;

  while ((match = entryRegex.exec(xml)) !== null) {
    const content = match[1];

    const title = extractTag(content, 'title').replace(/\s+/g, ' ').trim();
    const summary = extractTag(content, 'summary').replace(/\s+/g, ' ').trim();
    const published = extractTag(content, 'published');
    const arxivId = extractArxivId(content);
    const authors = extractAuthors(content);
    const license = extractLicense(content);
    const link = `https://arxiv.org/abs/${arxivId}`;

    if (!title || !arxivId) continue;

    const canSummarize = SUMMARY_ALLOWED_LICENSES.has(license);

    articles.push({
      title,
      url: link,
      description: canSummarize ? summary.slice(0, 500) : '',
      source: source.name,
      sourceId: source.id,
      sourceTrustGrade: source.trustGrade,
      category: source.category,
      publishedAt: published ? new Date(published).toISOString() : new Date().toISOString(),
      license,
      canSummarize,
      authors,
      arxivId,
    });
  }

  return articles;
}

function extractTag(content: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
  const match = regex.exec(content);
  return match ? match[1] : '';
}

function extractArxivId(content: string): string {
  const idTag = extractTag(content, 'id');
  const match = /abs\/(.+)$/.exec(idTag);
  return match ? match[1] : '';
}

function extractAuthors(content: string): string {
  const authorRegex = /<author>\s*<name>([^<]+)<\/name>/gi;
  const authors: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = authorRegex.exec(content)) !== null) {
    authors.push(match[1].trim());
  }
  return authors.slice(0, 5).join(', ') + (authors.length > 5 ? ' et al.' : '');
}

function extractLicense(content: string): string {
  const linkRegex = /<arxiv:license[^>]*>([^<]*)<\/arxiv:license>/i;
  const match = linkRegex.exec(content);
  if (match) return match[1].trim();

  // Fallback: check link with title="license"
  const licenseLinkRegex = /<link[^>]+title=["']license["'][^>]+href=["']([^"']+)["']/i;
  const linkMatch = licenseLinkRegex.exec(content);
  return linkMatch ? linkMatch[1] : 'unknown';
}
