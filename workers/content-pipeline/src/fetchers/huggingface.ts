import type { Source } from '../config/sources';
import type { FetchedArticle } from './rss';

interface HFPaper {
  paper: {
    id: string;
    title: string;
    summary: string;
    authors: { name: string }[];
    publishedAt: string;
  };
}

export async function fetchHuggingFace(source: Source): Promise<FetchedArticle[]> {
  try {
    const response = await fetch(source.url, {
      headers: { 'User-Agent': 'ttalkkak-bot/1.0 (+https://ttalkkak.com)' },
    });

    if (!response.ok) {
      console.error(`HuggingFace fetch failed: ${response.status}`);
      return [];
    }

    const papers: HFPaper[] = await response.json();

    return papers.slice(0, 20).map((item) => ({
      title: item.paper.title,
      url: `https://huggingface.co/papers/${item.paper.id}`,
      description: item.paper.summary?.slice(0, 500) || '',
      source: source.name,
      sourceId: source.id,
      sourceTrustGrade: source.trustGrade,
      category: source.category,
      publishedAt: item.paper.publishedAt || new Date().toISOString(),
    }));
  } catch (error) {
    console.error('HuggingFace fetch error:', error);
    return [];
  }
}
