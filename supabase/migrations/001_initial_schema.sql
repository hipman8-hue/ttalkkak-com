-- ============================================
-- 딸깍.com Initial Database Schema
-- Supabase PostgreSQL
-- ============================================

-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- ============================================
-- Sources (RSS/API feed sources with trust grades)
-- ============================================
create table sources (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  url text not null unique,
  feed_type text not null check (feed_type in ('rss', 'api', 'scrape')),
  trust_grade text not null default 'B' check (trust_grade in ('S', 'A', 'B', 'C')),
  auto_publish_threshold int not null default 7,
  total_articles int not null default 0,
  avg_quality decimal(3,1) default 0.0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================
-- Articles (auto-collected, AI-summarized content)
-- ============================================
create table articles (
  id uuid primary key default uuid_generate_v4(),
  source_id uuid references sources(id) on delete set null,
  source_name text not null,
  title text not null,
  summary_ko text,
  summary_en text,
  category text not null check (category in ('news', 'research', 'tool', 'tip')),
  tags text[] default '{}',
  quality_score int check (quality_score between 1 and 10),
  difficulty text check (difficulty in ('beginner', 'intermediate', 'advanced')),
  original_url text not null,
  license text,
  image_url text,
  is_published boolean not null default false,
  view_count int not null default 0,
  upvotes int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_articles_category on articles(category);
create index idx_articles_created on articles(created_at desc);
create index idx_articles_published on articles(is_published, created_at desc);
create index idx_articles_quality on articles(quality_score desc);

-- ============================================
-- Tools (AI tool directory)
-- ============================================
create table tools (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  description text not null,
  category text not null,
  pricing text,
  website_url text not null,
  affiliate_url text,
  logo_url text,
  rating decimal(2,1) default 0.0,
  review_count int not null default 0,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_tools_category on tools(category);
create index idx_tools_rating on tools(rating desc);

-- ============================================
-- Users (OAuth authenticated)
-- ============================================
create table user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url text,
  provider text not null,
  karma int not null default 0,
  trust_level int not null default 0 check (trust_level between 0 and 4),
  comment_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_users_trust on user_profiles(trust_level);

-- ============================================
-- Comments
-- ============================================
create table comments (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references user_profiles(id) on delete cascade,
  content_id uuid not null,
  content_type text not null check (content_type in ('article', 'tool', 'discussion')),
  body text not null check (char_length(body) between 1 and 5000),
  upvotes int not null default 0,
  flags int not null default 0,
  ai_toxicity_score decimal(3,2),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_comments_content on comments(content_type, content_id, created_at desc);
create index idx_comments_user on comments(user_id);

-- ============================================
-- Votes
-- ============================================
create table votes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references user_profiles(id) on delete cascade,
  target_id uuid not null,
  target_type text not null check (target_type in ('article', 'comment', 'tool')),
  direction text not null default 'up' check (direction in ('up', 'down')),
  created_at timestamptz not null default now(),
  unique (user_id, target_id, target_type)
);

create index idx_votes_target on votes(target_type, target_id);

-- ============================================
-- Content Hashes (dedup)
-- ============================================
create table content_hashes (
  url_hash text primary key,
  source text not null,
  original_url text not null,
  fetched_at timestamptz not null default now()
);

-- ============================================
-- Moderation Actions (public log)
-- ============================================
create table mod_actions (
  id uuid primary key default uuid_generate_v4(),
  moderator_id uuid references user_profiles(id) on delete set null,
  target_id uuid not null,
  target_type text not null check (target_type in ('comment', 'user', 'article')),
  action_type text not null check (action_type in ('warn', 'hide', 'unhide', 'ban', 'unban')),
  reason text not null,
  created_at timestamptz not null default now()
);

create index idx_mod_actions_created on mod_actions(created_at desc);

-- ============================================
-- Row Level Security (RLS)
-- ============================================

-- Articles: public read, admin write
alter table articles enable row level security;
create policy "Articles are publicly readable" on articles for select using (is_published = true);

-- Tools: public read
alter table tools enable row level security;
create policy "Tools are publicly readable" on tools for select using (true);

-- User profiles: public read, self write
alter table user_profiles enable row level security;
create policy "Profiles are publicly readable" on user_profiles for select using (true);
create policy "Users can update own profile" on user_profiles for update using (auth.uid() = id);

-- Comments: public read (non-hidden), authenticated write
alter table comments enable row level security;
create policy "Non-hidden comments are readable" on comments for select using (is_hidden = false);
create policy "Authenticated users can comment" on comments for insert with check (auth.uid() = user_id);
create policy "Users can edit own comments" on comments for update using (auth.uid() = user_id);

-- Votes: authenticated users
alter table votes enable row level security;
create policy "Votes are readable" on votes for select using (true);
create policy "Authenticated users can vote" on votes for insert with check (auth.uid() = user_id);
create policy "Users can remove own votes" on votes for delete using (auth.uid() = user_id);

-- Mod actions: public read
alter table mod_actions enable row level security;
create policy "Mod actions are publicly readable" on mod_actions for select using (true);

-- Sources: public read
alter table sources enable row level security;
create policy "Sources are publicly readable" on sources for select using (true);

-- Content hashes: service role only (no public access needed)
alter table content_hashes enable row level security;
