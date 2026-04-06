import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || '';

const isConfigured = supabaseUrl.length > 0 && supabaseAnonKey.length > 0;

export const supabase: SupabaseClient | null = isConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export interface Article {
  id: string;
  source_name: string;
  title: string;
  summary_ko: string | null;
  summary_en: string | null;
  category: 'news' | 'research' | 'tool' | 'tip';
  tags: string[];
  quality_score: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | null;
  original_url: string;
  license: string | null;
  image_url: string | null;
  is_published: boolean;
  view_count: number;
  upvotes: number;
  created_at: string;
}

export interface Tool {
  id: string;
  name: string;
  description: string;
  category: string;
  pricing: string | null;
  website_url: string;
  affiliate_url: string | null;
  logo_url: string | null;
  rating: number;
  review_count: number;
  is_featured: boolean;
  created_at: string;
}

export async function getArticles(
  category?: string,
  limit = 20,
  offset = 0,
): Promise<Article[]> {
  if (!supabase) return [];

  let query = supabase
    .from('articles')
    .select('*')
    .eq('is_published', true)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (category) {
    query = query.eq('category', category);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Error fetching articles:', error);
    return [];
  }
  return data || [];
}

export async function getArticleBySlug(id: string): Promise<Article | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .eq('id', id)
    .eq('is_published', true)
    .single();

  if (error) return null;
  return data;
}

export async function getTools(category?: string): Promise<Tool[]> {
  if (!supabase) return [];

  let query = supabase
    .from('tools')
    .select('*')
    .order('rating', { ascending: false });

  if (category) {
    query = query.eq('category', category);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Error fetching tools:', error);
    return [];
  }
  return data || [];
}
