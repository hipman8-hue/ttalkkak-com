import type { SummarizedArticle } from './ai-summarizer';
import type { Source } from '../config/sources';

export interface PublishDecision {
  article: SummarizedArticle;
  shouldPublish: boolean;
  reason: string;
}

export function decidePublish(
  article: SummarizedArticle,
  source: Source,
): PublishDecision {
  const threshold = source.autoPublishThreshold;
  const score = article.qualityScore;

  // Articles without summary (fallback) need manual review
  if (!article.summaryKo && !article.summaryEn) {
    return {
      article,
      shouldPublish: false,
      reason: `No summary generated. Saved as title+link only.`,
    };
  }

  if (score >= threshold) {
    return {
      article,
      shouldPublish: true,
      reason: `Quality ${score}/10 >= threshold ${threshold} (${source.trustGrade}-grade)`,
    };
  }

  return {
    article,
    shouldPublish: false,
    reason: `Quality ${score}/10 < threshold ${threshold} (${source.trustGrade}-grade). Held for review.`,
  };
}

export function processBatch(
  articles: SummarizedArticle[],
  sourcesMap: Map<string, Source>,
): PublishDecision[] {
  return articles.map((article) => {
    const source = sourcesMap.get(article.sourceId);
    if (!source) {
      return {
        article,
        shouldPublish: false,
        reason: 'Unknown source',
      };
    }
    return decidePublish(article, source);
  });
}
