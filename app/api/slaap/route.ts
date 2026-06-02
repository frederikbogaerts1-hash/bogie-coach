import { NextResponse } from 'next/server';
import { generateJson } from '@/lib/ai/router';
import { getRequestUser } from '@/lib/supabase/server';
import { SLAAP_SYSTEM } from '@/lib/ai/prompts';

interface SlaapAdvies {
  advice: string;
  recommendedDeepWorkBlocks: number;
  sleepDebtNote: string;
}

export async function POST(req: Request) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });

  try {
    const { hoursSlept, qualityScore } = (await req.json()) as {
      hoursSlept?: number;
      qualityScore?: number;
    };
    if (hoursSlept == null) {
      return NextResponse.json({ error: 'Geen slaapuren opgegeven' }, { status: 400 });
    }

    const advies = await generateJson<SlaapAdvies>('slaapAdvies', {
      system: SLAAP_SYSTEM,
      messages: [
        {
          role: 'user',
          content: `Ik heb ${hoursSlept} uur geslapen met een kwaliteitsscore van ${
            qualityScore ?? 'onbekend'
          }/10. Geef advies.`,
        },
      ],
    });

    const { data, error } = await user.client
      .from('sleep_logs')
      .insert({
        user_id: user.userId,
        hours_slept: hoursSlept,
        sleep_quality_score: qualityScore ?? null,
        deep_work_blocks_recommended: Math.round(advies.recommendedDeepWorkBlocks) || null,
      })
      .select()
      .single();
    if (error) throw error;

    return NextResponse.json({ advies, log: data });
  } catch (error) {
    console.error('slaap route error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}
