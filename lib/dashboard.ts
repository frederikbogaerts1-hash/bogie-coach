import { getSupabaseBrowser } from './supabase/client';

export async function getDashboardData() {
  const supabase = getSupabaseBrowser();
  
  const [
    { data: sleepLogs },
    { data: budget },
    { data: priorities }
  ] = await Promise.all([
    // Latest sleep log
    supabase.from('sleep_logs')
      .select('hours_slept, calculated_sleep_debt')
      .order('date', { ascending: false })
      .limit(1)
      .single(),
    
    // Quick 'In My Pocket' rough mock query if view isn't there
    // A real app uses the view we created.
    supabase.from('finance_transactions')
      .select('amount, is_recurring')
      .gte('transaction_date', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
      
    // Top 3 priorities
    supabase.from('business_daily_actions')
      .select('id, action_text, is_completed')
      .eq('is_completed', false)
      .limit(3)
  ]);

  let inMyPocket = 150; // Mock base budget
  if (budget) {
      const spent = budget.filter(t => t.amount < 0 && !t.is_recurring).reduce((acc, t) => acc + Number(t.amount), 0);
      inMyPocket += spent; 
  }

  return {
    sleep: sleepLogs || { hours_slept: 0, calculated_sleep_debt: 0 },
    inMyPocket,
    priorities: priorities || [],
  };
}
