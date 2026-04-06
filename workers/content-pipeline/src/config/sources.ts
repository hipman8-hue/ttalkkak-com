export interface Source {
  id: string;
  name: string;
  url: string;
  feedType: 'rss' | 'api';
  trustGrade: 'S' | 'A' | 'B' | 'C';
  autoPublishThreshold: number;
  category: 'news' | 'research' | 'tool' | 'tip';
}

export const sources: Source[] = [
  // S-grade: highest trust, threshold 6+
  {
    id: 'techcrunch-ai',
    name: 'TechCrunch AI',
    url: 'https://techcrunch.com/category/artificial-intelligence/feed/',
    feedType: 'rss',
    trustGrade: 'S',
    autoPublishThreshold: 6,
    category: 'news',
  },
  {
    id: 'the-verge-ai',
    name: 'The Verge AI',
    url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml',
    feedType: 'rss',
    trustGrade: 'S',
    autoPublishThreshold: 6,
    category: 'news',
  },
  {
    id: 'mit-tech-review',
    name: 'MIT Technology Review',
    url: 'https://www.technologyreview.com/feed/',
    feedType: 'rss',
    trustGrade: 'S',
    autoPublishThreshold: 6,
    category: 'news',
  },
  // A-grade: high trust, threshold 7+
  {
    id: 'arxiv-ai',
    name: 'ArXiv AI',
    url: 'https://export.arxiv.org/api/query?search_query=cat:cs.AI+OR+cat:cs.CL+OR+cat:cs.LG&sortBy=submittedDate&sortOrder=descending&max_results=20',
    feedType: 'api',
    trustGrade: 'A',
    autoPublishThreshold: 7,
    category: 'research',
  },
  {
    id: 'huggingface-papers',
    name: 'HuggingFace Daily Papers',
    url: 'https://huggingface.co/api/daily_papers',
    feedType: 'api',
    trustGrade: 'A',
    autoPublishThreshold: 7,
    category: 'research',
  },
  // B-grade: moderate trust, threshold 8+
  {
    id: 'openai-blog',
    name: 'OpenAI Blog',
    url: 'https://openai.com/blog/rss.xml',
    feedType: 'rss',
    trustGrade: 'B',
    autoPublishThreshold: 8,
    category: 'news',
  },
  {
    id: 'anthropic-news',
    name: 'Anthropic News',
    url: 'https://www.anthropic.com/rss.xml',
    feedType: 'rss',
    trustGrade: 'B',
    autoPublishThreshold: 8,
    category: 'news',
  },
  {
    id: 'github-trending',
    name: 'GitHub Trending',
    url: 'https://api.github.com/search/repositories?q=topic:ai+topic:machine-learning&sort=stars&order=desc&per_page=10',
    feedType: 'api',
    trustGrade: 'B',
    autoPublishThreshold: 8,
    category: 'tool',
  },
];
