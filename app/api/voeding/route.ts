import { NextResponse } from 'next/server';
import { generateJson } from '@/lib/ai/router';
import { getRequestUser } from '@/lib/supabase/server';
import { VOEDING_SYSTEM } from '@/lib/ai/prompts';

interface VoedingAnalyse {
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  insulinScore: number;
  advice: string;
}

export async function POST(req: Request) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });

  try {
    const { meal, image } = (await req.json()) as { meal?: string; image?: string };
    if (!meal && !image) {
      return NextResponse.json({ error: 'Geen maaltijd opgegeven' }, { status: 400 });
    }

    const analyse = await generateJson<VoedingAnalyse>('voedingAnalyse', {
      system: VOEDING_SYSTEM,
      messages: [{ role: 'user', content: meal ?? 'Analyseer deze maaltijd.' }],
      image,
    });

    const { data, error } = await user.client
      .from('nutrition_logs')
      .insert({
        user_id: user.userId,
        meal_description: analyse.description,
        calories: Math.round(analyse.calories),
        protein: Math.round(analyse.protein),
        carbs: Math.round(analyse.carbs),
        fat: Math.round(analyse.fat),
        insulin_response_score: Math.round(analyse.insulinScore),
        notes: analyse.advice,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ analyse, log: data });
  } catch (error) {
    console.error('voeding route error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });

  const { data, error } = await user.client
    .from('nutrition_logs')
    .select('*')
    .order('logged_at', { ascending: false })
    .limit(20);

  if (error) {
    console.error('voeding GET error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
  return NextResponse.json({ logs: data });
}
