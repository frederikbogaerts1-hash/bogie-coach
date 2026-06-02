import { GoogleGenAI } from '@google/genai';
import type { JsonGenRequest } from '../types';
import { EMBEDDING_MODEL } from '../config';

let _client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!_client) {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) throw new Error('GOOGLE_API_KEY not configured');
    _client = new GoogleGenAI({ apiKey });
  }
  return _client;
}

export async function geminiGenerateJson<T>(model: string, req: JsonGenRequest): Promise<T> {
  const ai = getClient();

  const config = {
    systemInstruction: req.system,
    responseMimeType: 'application/json',
  };

  if (req.image) {
    const match = req.image.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) throw new Error('Invalid image data URL');
    const [, mimeType, data] = match;
    const lastUserText =
      req.messages.findLast?.((m) => m.role === 'user')?.content ??
      req.messages.slice().reverse().find((m) => m.role === 'user')?.content ??
      'Analyseer deze afbeelding.';

    const result = await ai.models.generateContent({
      model,
      contents: [{ inlineData: { mimeType, data } }, { text: lastUserText }],
      config,
    });

    return JSON.parse(result.text ?? '{}') as T;
  }

  const nonSystemMessages = req.messages.filter((m) => m.role !== 'system');
  const history = nonSystemMessages.slice(0, -1).map((m) => ({
    role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
    parts: [{ text: m.content }],
  }));
  const lastMsg = nonSystemMessages[nonSystemMessages.length - 1];

  const chat = ai.chats.create({ model, history, config });
  const result = await chat.sendMessage({ message: lastMsg?.content ?? '' });

  return JSON.parse(result.text ?? '{}') as T;
}

/** Embed a single text into a 768-dim vector via Gemini text-embedding-004. */
export async function geminiEmbed(text: string): Promise<number[]> {
  const ai = getClient();
  const result = await ai.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: text,
  });

  const values = result.embeddings?.[0]?.values;
  if (!values || values.length === 0) {
    throw new Error('Gemini returned no embedding values');
  }
  return values;
}
