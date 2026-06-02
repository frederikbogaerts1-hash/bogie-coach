import { NextResponse } from 'next/server';
import { generateJson } from '@/lib/ai/router';
import { getRequestUser } from '@/lib/supabase/server';
import { MENTAAL_SYSTEM } from '@/lib/ai/prompts';
import type { AiMessage } from '@/lib/ai/types';

interface MentaalReflectie {
  response: string;
  stressPattern: string | null;
  stoicAdvice: string;
}

export async function POST(req: Request) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });

  try {
    const { message, history } = (await req.json()) as {
      message?: string;
      history?: AiMessage[];
    };
    if (!message) return NextResponse.json({ error: 'Geen bericht' }, { status: 400 });

    const messages: AiMessage[] = [...(history ?? []), { role: 'user', content: message }];

    const reflectie = await generateJson<MentaalReflectie>('mentaalReflectie', {
      system: MENTAAL_SYSTEM,
      messages,
    });

    const { error } = await user.client.from('mental_reflections').insert({
      user_id: user.userId,
      user_input: message,
      ai_response: reflectie.response,
      stress_pattern_detected: reflectie.stressPattern,
      stoic_advice_applied: reflectie.stoicAdvice,
    });
    if (error) throw error;

    return NextResponse.json({ reflectie });
  } catch (error) {
    console.error('mentaal route error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}
