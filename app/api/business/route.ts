import { NextResponse } from 'next/server';
import { generateJson } from '@/lib/ai/router';
import { getRequestUser } from '@/lib/supabase/server';
import { BUSINESS_SYSTEM } from '@/lib/ai/prompts';

interface BusinessBreakdown {
  actions: string[];
}

export async function POST(req: Request) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });

  try {
    const { goal } = (await req.json()) as { goal?: string };
    if (!goal) return NextResponse.json({ error: 'Geen doel opgegeven' }, { status: 400 });

    const breakdown = await generateJson<BusinessBreakdown>('businessBreakdown', {
      system: BUSINESS_SYSTEM,
      messages: [{ role: 'user', content: `Doel: ${goal}` }],
    });

    const { data: project, error: pErr } = await user.client
      .from('business_projects')
      .insert({ user_id: user.userId, title: goal, objective: goal })
      .select()
      .single();
    if (pErr) throw pErr;

    const rows = (breakdown.actions ?? []).map((text) => ({
      project_id: project.id,
      action_text: text,
    }));
    if (rows.length > 0) {
      const { error: aErr } = await user.client.from('business_daily_actions').insert(rows);
      if (aErr) throw aErr;
    }

    return NextResponse.json({ breakdown, projectId: project.id });
  } catch (error) {
    console.error('business route error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}
