-- 9. DASHBOARD SPECIFIC HELPERS
-- View to get "In My Pocket" budget
create or replace view public.finance_budget_overview as
select 
  user_id,
  sum(amount) filter (where is_recurring = false and amount < 0) as current_week_spend,
  sum(amount) filter (where is_recurring = false and amount > 0) as current_week_income
from public.finance_transactions
where transaction_date >= date_trunc('week', current_date);

-- Get top 3 active priorities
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
