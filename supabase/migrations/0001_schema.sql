-- Bogie AI — initial schema (Supabase / Postgres + pgvector)
-- Run this first, before 0002 and 0003.

create extension if not exists vector;

-- 1. PROFILES (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  display_name text,
  created_at timestamptz default timezone('utc', now()) not null
);

-- 2. KNOWLEDGE BASE (RAG) — embeddings via Gemini text-embedding-004 (768 dims)
create table if not exists public.knowledge_base (
  id uuid default gen_random_uuid() primary key,
  domain text not null,
  source_title text not null,
  source_author text,
  content text not null,
  embedding vector(768),
  added_by_agent boolean default false,
  created_at timestamptz default timezone('utc', now()) not null
);

create index if not exists knowledge_base_embedding_idx
  on public.knowledge_base using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- 3. VOEDING
create table if not exists public.nutrition_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  logged_at timestamptz default timezone('utc', now()) not null,
  image_url text,
  meal_description text,
  calories integer,
  protein integer,
  carbs integer,
  fat integer,
  insulin_response_score integer,
  notes text
);

-- 4. FITNESS
create table if not exists public.fitness_workouts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  date date default current_date not null,
  notes text,
  created_at timestamptz default timezone('utc', now()) not null
);

create table if not exists public.fitness_exercises (
  id uuid default gen_random_uuid() primary key,
  workout_id uuid references public.fitness_workouts(id) on delete cascade not null,
  exercise_name text not null,
  sets integer not null,
  reps integer not null,
  weight numeric,
  rpe integer,
  progressive_overload_achieved boolean default false
);

-- 5. SLAAP
create table if not exists public.sleep_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  date date default current_date not null,
  hours_slept numeric not null,
  sleep_quality_score integer,
  calculated_sleep_debt numeric,
  deep_work_blocks_recommended integer,
  created_at timestamptz default timezone('utc', now()) not null
);

-- 6. BUSINESS
create table if not exists public.business_projects (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  objective text,
  status text default 'active',
  created_at timestamptz default timezone('utc', now()) not null
);

create table if not exists public.business_daily_actions (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references public.business_projects(id) on delete cascade not null,
  action_text text not null,
  is_completed boolean default false,
  planned_for date default current_date,
  created_at timestamptz default timezone('utc', now()) not null
);

-- 7. FINANCIËN
create table if not exists public.finance_transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  transaction_date date default current_date not null,
  amount numeric not null,
  description text,
  ai_category text,
  is_recurring boolean default false,
  created_at timestamptz default timezone('utc', now()) not null
);

-- 8. MENTAAL
create table if not exists public.mental_reflections (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default timezone('utc', now()) not null,
  user_input text not null,
  ai_response text not null,
  stress_pattern_detected text,
  stoic_advice_applied text
);

-- RAG similarity search (cosine). Returns most relevant knowledge rows.
create or replace function public.match_knowledge(
  query_embedding vector(768),
  match_count int default 5,
  filter_domain text default null
)
returns table (
  id uuid,
  domain text,
  source_title text,
  content text,
  similarity float
)
language sql stable
as $$
  select
    kb.id,
    kb.domain,
    kb.source_title,
    kb.content,
    1 - (kb.embedding <=> query_embedding) as similarity
  from public.knowledge_base kb
  where kb.embedding is not null
    and (filter_domain is null or kb.domain = filter_domain)
  order by kb.embedding <=> query_embedding
  limit match_count;
$$;
