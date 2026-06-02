-- Bogie AI — volledige baseline-migratie (schema + RLS + auth-trigger + dashboard-views).
-- Idempotent: begint met drops zodat herdraaien of een vervuild project veilig schoon opbouwt.
-- Historie: vervangt de oude losse 0001-0004 (showroom-collisie waarbij `create table
-- if not exists profiles` een vreemde profiles-tabel behield -> signup 500). Eén bron van waarheid.

-- ============================================================================
-- 0. DROP (defensief: ruimt vorige/vervuilende objecten; cascade ruimt FK's/policies).
-- ============================================================================
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.match_knowledge(vector, int, text) cascade;

drop view if exists public.finance_budget_overview cascade;
drop view if exists public.business_priorities cascade;

drop table if exists public.mental_reflections      cascade;
drop table if exists public.finance_transactions    cascade;
drop table if exists public.business_daily_actions  cascade;
drop table if exists public.business_projects       cascade;
drop table if exists public.sleep_logs              cascade;
drop table if exists public.fitness_exercises       cascade;
drop table if exists public.fitness_workouts        cascade;
drop table if exists public.nutrition_logs          cascade;
drop table if exists public.knowledge_base          cascade;
drop table if exists public.profiles                cascade;  -- verwijdert showroom-profiles + 3 junk-rijen

-- ============================================================================
-- 1. SCHEMA (= 0001)
-- ============================================================================
create extension if not exists vector;

create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  display_name text,
  created_at timestamptz default timezone('utc', now()) not null
);

create table public.knowledge_base (
  id uuid default gen_random_uuid() primary key,
  domain text not null,
  source_title text not null,
  source_author text,
  content text not null,
  embedding vector(768),
  added_by_agent boolean default false,
  created_at timestamptz default timezone('utc', now()) not null
);

create index knowledge_base_embedding_idx
  on public.knowledge_base using ivfflat (embedding vector_cosine_ops) with (lists = 100);

create table public.nutrition_logs (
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

create table public.fitness_workouts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  date date default current_date not null,
  notes text,
  created_at timestamptz default timezone('utc', now()) not null
);

create table public.fitness_exercises (
  id uuid default gen_random_uuid() primary key,
  workout_id uuid references public.fitness_workouts(id) on delete cascade not null,
  exercise_name text not null,
  sets integer not null,
  reps integer not null,
  weight numeric,
  rpe integer,
  progressive_overload_achieved boolean default false
);

create table public.sleep_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  date date default current_date not null,
  hours_slept numeric not null,
  sleep_quality_score integer,
  calculated_sleep_debt numeric,
  deep_work_blocks_recommended integer,
  created_at timestamptz default timezone('utc', now()) not null
);

create table public.business_projects (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  objective text,
  status text default 'active',
  created_at timestamptz default timezone('utc', now()) not null
);

create table public.business_daily_actions (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references public.business_projects(id) on delete cascade not null,
  action_text text not null,
  is_completed boolean default false,
  planned_for date default current_date,
  created_at timestamptz default timezone('utc', now()) not null
);

create table public.finance_transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  transaction_date date default current_date not null,
  amount numeric not null,
  description text,
  ai_category text,
  is_recurring boolean default false,
  created_at timestamptz default timezone('utc', now()) not null
);

create table public.mental_reflections (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default timezone('utc', now()) not null,
  user_input text not null,
  ai_response text not null,
  stress_pattern_detected text,
  stoic_advice_applied text
);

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

-- ============================================================================
-- 2. RLS + auth-trigger (= 0002 + 0004 gefixte trigger)
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', new.email))
  on conflict (id) do nothing;
  return new;
exception
  when others then
    raise warning 'handle_new_user faalde voor %: %', new.id, sqlerrm;
    return new;
end;
$$;

alter function public.handle_new_user() owner to postgres;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles               enable row level security;
alter table public.knowledge_base         enable row level security;
alter table public.nutrition_logs         enable row level security;
alter table public.fitness_workouts       enable row level security;
alter table public.fitness_exercises      enable row level security;
alter table public.sleep_logs             enable row level security;
alter table public.business_projects      enable row level security;
alter table public.business_daily_actions enable row level security;
alter table public.finance_transactions   enable row level security;
alter table public.mental_reflections     enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
grant insert on public.profiles to postgres, service_role;

create policy "knowledge_select_auth" on public.knowledge_base
  for select using (auth.role() = 'authenticated');
create policy "knowledge_insert_auth" on public.knowledge_base
  for insert with check (auth.role() = 'authenticated');

create policy "nutrition_all_own" on public.nutrition_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "fitness_workouts_all_own" on public.fitness_workouts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "sleep_all_own" on public.sleep_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "business_projects_all_own" on public.business_projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "finance_all_own" on public.finance_transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "mental_all_own" on public.mental_reflections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "fitness_exercises_all_own" on public.fitness_exercises
  for all using (
    exists (select 1 from public.fitness_workouts w
            where w.id = workout_id and w.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.fitness_workouts w
            where w.id = workout_id and w.user_id = auth.uid())
  );

create policy "business_actions_all_own" on public.business_daily_actions
  for all using (
    exists (select 1 from public.business_projects p
            where p.id = project_id and p.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.business_projects p
            where p.id = project_id and p.user_id = auth.uid())
  );

-- ============================================================================
-- 3. DASHBOARD VIEWS (= 0003)
-- ============================================================================
create or replace view public.finance_budget_overview as
select
  user_id,
  sum(amount) filter (where is_recurring = false and amount < 0) as current_week_spend,
  sum(amount) filter (where is_recurring = false and amount > 0) as current_week_income
from public.finance_transactions
where transaction_date >= date_trunc('week', current_date)
group by user_id;

create or replace view public.business_priorities as
select
  bda.id,
  bda.project_id,
  bda.action_text,
  bda.is_completed,
  bp.user_id
from public.business_daily_actions bda
join public.business_projects bp on bp.id = bda.project_id
where bda.is_completed = false
order by bda.created_at asc
limit 3;
