import { NextResponse } from 'next/server';
import { generateEmbedding } from '@/lib/ai/router';
import { getRequestUser } from '@/lib/supabase/server';

export async function POST(req: Request) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });

  try {
    const { domain, sourceTitle, sourceAuthor, content } = (await req.json()) as {
      domain?: string;
      sourceTitle?: string;
      sourceAuthor?: string;
      content?: string;
    };
    if (!domain || !sourceTitle || !content) {
      return NextResponse.json(
        { error: 'domain, sourceTitle en content zijn vereist' },
        { status: 400 },
      );
    }

    const embedding = await generateEmbedding(content);

    const { data, error } = await user.client
      .from('knowledge_base')
      .insert({
        domain,
        source_title: sourceTitle,
        source_author: sourceAuthor ?? null,
        content,
        embedding,
      })
      .select('id')
      .single();
    if (error) throw error;

    return NextResponse.json({ id: data.id });
  } catch (error) {
    console.error('embed route error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}
