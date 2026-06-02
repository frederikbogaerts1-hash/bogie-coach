import type { JsonGenRequest } from '../types';

export async function ollamaGenerateJson<T>(model: string, req: JsonGenRequest): Promise<T> {
  const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
  
  // Ollama expects messages array
  const messages = [
    { role: 'system', content: req.system },
    ...req.messages,
  ];

  try {
    const response = await fetch(`${ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        format: 'json',
        stream: false,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.statusText}`);
    }

    const data = await response.json();
    return JSON.parse(data.message?.content ?? '{}') as T;
  } catch (error) {
    console.warn(`Ollama failed, falling back to mock or throwing error`, error);
    throw error;
  }
}
