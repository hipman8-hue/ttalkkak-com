import type { FetchedArticle } from '../fetchers/rss';

export interface SummarizedArticle extends FetchedArticle {
  summaryKo: string;
  summaryEn: string;
  tags: string[];
  qualityScore: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

const SYSTEM_PROMPT = `You are an AI content curator for ttalkkak.com (딸깍.com), a Korean AI news curation site. Analyze the given article and respond in valid JSON only.

Required JSON format:
{
  "summary_ko": "Korean summary, 3-5 sentences. Clear and informative.",
  "summary_en": "English summary, 3-5 sentences.",
  "tags": ["tag1", "tag2", "tag3"],
  "quality_score": 7,
  "difficulty": "intermediate"
}

Rules:
- summary_ko: Natural Korean, not machine-translated. Capture the key information.
- summary_en: Concise English summary.
- tags: 3-5 relevant tags in English lowercase.
- quality_score: 1-10 based on information density, originality, timeliness, source credibility.
- difficulty: "beginner" (anyone can understand), "intermediate" (some technical background), "advanced" (requires deep ML/AI knowledge).
- Respond ONLY with the JSON object. No markdown, no explanation.`;

export async function summarizeArticle(
  article: FetchedArticle,
  geminiApiKey: string,
): Promise<SummarizedArticle | null> {
  const userPrompt = `Title: ${article.title}
Source: ${article.source}
Category: ${article.category}
Description: ${article.description}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${SYSTEM_PROMPT}\n\n${userPrompt}` }],
            },
          ],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 512,
            responseMimeType: 'application/json',
          },
        }),
      },
    );

    if (!response.ok) {
      console.error(`Gemini API error: ${response.status}`);
      // Return article without summary (title + link only)
      return fallbackArticle(article);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      return fallbackArticle(article);
    }

    const parsed = JSON.parse(text);

    return {
      ...article,
      summaryKo: parsed.summary_ko || '',
      summaryEn: parsed.summary_en || '',
      tags: parsed.tags || [],
      qualityScore: Math.min(10, Math.max(1, parsed.quality_score || 5)),
      difficulty: parsed.difficulty || 'intermediate',
    };
  } catch (error) {
    console.error(`Summarization error for "${article.title}":`, error);
    return fallbackArticle(article);
  }
}

function fallbackArticle(article: FetchedArticle): SummarizedArticle {
  return {
    ...article,
    summaryKo: '',
    summaryEn: '',
    tags: [],
    qualityScore: 5,
    difficulty: 'intermediate',
  };
}

export async function summarizeBatch(
  articles: FetchedArticle[],
  geminiApiKey: string,
  concurrency: number = 3,
): Promise<SummarizedArticle[]> {
  const results: SummarizedArticle[] = [];

  // Process in batches to respect rate limits
  for (let i = 0; i < articles.length; i += concurrency) {
    const batch = articles.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map((article) => summarizeArticle(article, geminiApiKey)),
    );

    for (const result of batchResults) {
      if (result) results.push(result);
    }

    // Small delay between batches for rate limiting
    if (i + concurrency < articles.length) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  return results;
}
