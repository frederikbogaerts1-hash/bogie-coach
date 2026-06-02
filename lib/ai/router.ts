import { AI_TASKS, PROVIDER_ENV_KEYS } from './config';
import type { AiTask } from './config';
import type { JsonGenRequest } from './types';
import { EMBEDDING_DIM } from './types';
import { geminiGenerateJson, geminiEmbed } from './providers/gemini';
import { ollamaGenerateJson } from './providers/ollama';

const MOCK_RESPONSES: Record<AiTask, unknown> = {
  voedingAnalyse: {
    description: 'Voorbeeldmaaltijd (mock)',
    calories: 450,
    protein: 25,
    carbs: 40,
    fat: 15,
    insulinScore: 3,
    advice: 'Mock-analyse. Voeg een echte GOOGLE_API_KEY toe voor accurate resultaten.',
  },
  fitnessCoach: {
    coachTip: 'Mock-tip: focus op techniek en progressieve overload.',
    exercises: [
      { name: 'Squat', sets: 3, reps: 5, weight: '100kg', instructions: 'Rug recht, diep zakken.' },
      { name: 'Bench Press', sets: 3, reps: 5, weight: '80kg', instructions: 'Schouderbladen intrekken.' },
    ],
  },
  slaapAdvies: {
    advice: 'Mock-advies: plan je deep work voor de middag, vermijd cafeïne na 14:00.',
    recommendedDeepWorkBlocks: 2,
    sleepDebtNote: 'Lichte slaapschuld gedetecteerd (mock).',
  },
  businessBreakdown: {
    actions: [
      'Definieer de MVP-scope (30 min)',
      'Maak een lijst van vereiste resources',
      'Zet een eerste tijdlijn uit in de agenda',
    ],
  },
  financienCategorie: {
    category: 'Overig',
    isRecurring: false,
    note: 'Mock-classificatie. Voeg een echte API key/Ollama config toe.',
  },
  mentaalReflectie: {
    response:
      'Besef: je hebt macht over je geest, niet over wat daarbuiten gebeurt. Richt je op je eigen acties.',
    stressPattern: null,
    stoicAdvice: 'Focus op je cirkel van invloed (mock).',
  },
};

export async function generateJson<T>(task: AiTask, req: JsonGenRequest): Promise<T> {
  const { provider, model } = AI_TASKS[task];
  const envKey = PROVIDER_ENV_KEYS[provider];

  if (envKey && !process.env[envKey]) {
    return MOCK_RESPONSES[task] as T;
  }

  try {
    if (provider === 'gemini') {
      return await geminiGenerateJson<T>(model, req);
    } else if (provider === 'ollama') {
      // If OLLAMA_URL is missing, we could fallback to mock, but let the provider handle fetch
      // For now, if it fails, catch below and return mock
      return await ollamaGenerateJson<T>(model, req);
    }
  } catch (error) {
    console.error(`Error with provider ${provider}:`, error);
    // Return mock as a safe fallback if Ollama (or Gemini) is down to prevent server crashes
    return MOCK_RESPONSES[task] as T;
  }
  
  return MOCK_RESPONSES[task] as T;
}

/** Returns a 768-dim embedding, or a zero vector when no API key is configured. */
export async function generateEmbedding(text: string): Promise<number[]> {
  if (!process.env.GOOGLE_API_KEY) {
    return new Array(EMBEDDING_DIM).fill(0);
  }
  return geminiEmbed(text);
}
