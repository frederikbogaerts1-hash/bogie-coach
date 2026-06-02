-- Bogie AI — Row Level Security + auth trigger. Run after 0001_schema.sql.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', new.email))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles            enable row level security;
alter table public.knowledge_base      enable row level security;
alter table public.nutrition_logs      enable row level security;
alter table public.fitness_workouts    enable row level security;
alter table public.fitness_exercises   enable row level security;
alter table public.sleep_logs          enable row level security;
alter table public.business_projects   enable row level security;
alter table public.business_daily_actions enable row level security;
alter table public.finance_transactions enable row level security;
alter table public.mental_reflections  enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

drop policy if exists "knowledge_select_auth" on public.knowledge_base;
drop policy if exists "knowledge_insert_auth" on public.knowledge_base;
create policy "knowledge_select_auth" on public.knowledge_base
  for select using (auth.role() = 'authenticated');
create policy "knowledge_insert_auth" on public.knowledge_base
  for insert with check (auth.role() = 'authenticated');

drop policy if exists "nutrition_all_own" on public.nutrition_logs;
create policy "nutrition_all_own" on public.nutrition_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "fitness_workouts_all_own" on public.fitness_workouts;
create policy "fitness_workouts_all_own" on public.fitness_workouts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "sleep_all_own" on public.sleep_logs;
create policy "sleep_all_own" on public.sleep_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "business_projects_all_own" on public.business_projects;
create policy "business_projects_all_own" on public.business_projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "finance_all_own" on public.finance_transactions;
create policy "finance_all_own" on public.finance_transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "mental_all_own" on public.mental_reflections;
create policy "mental_all_own" on public.mental_reflections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "fitness_exercises_all_own" on public.fitness_exercises;
create policy "fitness_exercises_all_own" on public.fitness_exercises
  for all using (
    exists (
      select 1 from public.fitness_workouts w
      where w.id = workout_id and w.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.fitness_workouts w
      where w.id = workout_id and w.user_id = auth.uid()
    )
  );

drop policy if exists "business_actions_all_own" on public.business_daily_actions;
create policy "business_actions_all_own" on public.business_daily_actions
  for all using (
    exists (
      select 1 from public.business_projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.business_projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );
