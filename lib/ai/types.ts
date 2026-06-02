export type AiTask =
  | 'voedingAnalyse'
  | 'fitnessCoach'
  | 'slaapAdvies'
  | 'businessBreakdown'
  | 'financienCategorie'
  | 'mentaalReflectie';

export interface AiMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface JsonGenRequest {
  system: string;
  messages: AiMessage[];
  image?: string; // base64 data URL (optional vision input)
}

/** Dimension of the Gemini text-embedding-004 output vector. */
export const EMBEDDING_DIM = 768;
