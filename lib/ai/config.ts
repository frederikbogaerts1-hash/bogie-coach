const GEMINI_MODEL = 'gemini-2.0-flash';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'hermes3:8b';

export const AI_TASKS = {
  // Zware logica en vision
  voedingAnalyse:     { provider: 'gemini' as const, model: GEMINI_MODEL },
  fitnessCoach:       { provider: 'gemini' as const, model: GEMINI_MODEL },
  slaapAdvies:        { provider: 'gemini' as const, model: GEMINI_MODEL },
  
  // Eenvoudige NLP / Tekstanalyse: gebruik Ollama (kostenbesparend)
  businessBreakdown:  { provider: 'ollama' as const, model: OLLAMA_MODEL },
  financienCategorie: { provider: 'ollama' as const, model: OLLAMA_MODEL },
  mentaalReflectie:   { provider: 'ollama' as const, model: OLLAMA_MODEL },
} as const;

export type AiTask   = keyof typeof AI_TASKS;
export type Provider = (typeof AI_TASKS)[AiTask]['provider'];

export const PROVIDER_ENV_KEYS: Record<Provider, string | null> = {
  gemini: 'GOOGLE_API_KEY',
  ollama: null, // Ollama draait lokaal of via een base URL (OLLAMA_URL), vaak geen API key nodig
};

/** Embedding model — same Google API key, free tier. */
export const EMBEDDING_MODEL = 'text-embedding-004';
