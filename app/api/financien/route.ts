import { NextResponse } from 'next/server';
import { generateJson } from '@/lib/ai/router';
import { getRequestUser } from '@/lib/supabase/server';
import { FINANCIEN_SYSTEM } from '@/lib/ai/prompts';

interface FinancienCategorie {
  category: string;
  isRecurring: boolean;
  note: string;
}

export async function POST(req: Request) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });

  try {
    const { description, amount } = (await req.json()) as {
      description?: string;
      amount?: number;
    };
    if (!description || amount == null) {
      return NextResponse.json({ error: 'Omschrijving en bedrag vereist' }, { status: 400 });
    }

    const result = await generateJson<FinancienCategorie>('financienCategorie', {
      system: FINANCIEN_SYSTEM,
      messages: [{ role: 'user', content: `Transactie: "${description}", bedrag: €${amount}` }],
    });

    const { data, error } = await user.client
      .from('finance_transactions')
      .insert({
        user_id: user.userId,
        amount,
        description,
        ai_category: result.category,
        is_recurring: !!result.isRecurring,
      })
      .select()
      .single();
    if (error) throw error;

    return NextResponse.json({ result, transaction: data });
  } catch (error) {
    console.error('financien route error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}
