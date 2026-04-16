// Types pour la génération IA multi-provider

export type AIProvider = 'openai' | 'gemini' | 'mistral';

export type AIProviderConfig = {
  id: AIProvider;
  name: string;
  baseUrl: string;
  defaultModel: string;
  models: string[];
};

/** Clé API utilisateur telle qu'elle apparaît côté client (sans la clé en clair). */
export type UserAPIKey = {
  id: string;
  user_id: string;
  provider: AIProvider;
  key_hint: string;
  label: string | null;
  created_at: string;
};

/** Payload envoyé au serveur pour sauvegarder une clé. */
export type UserAPIKeyInsert = {
  provider: AIProvider;
  api_key: string;
  label?: string;
};

/** Carte générée par l'IA avant insertion en base. */
export type GeneratedCard = {
  type: 'basic' | 'cloze';
  front: string;
  back: string;
};

/** Requête envoyée à l'Edge Function generate-cards. */
export type GenerateCardsRequest = {
  deck_id: string;
  content: string;
  provider?: AIProvider;
  model?: string;
  card_count?: number;
};

/** Réponse de l'Edge Function generate-cards. */
export type GenerateCardsResponse = {
  cards: GeneratedCard[];
  provider: AIProvider;
  model: string;
  duration_ms: number;
};

/** Providers disponibles avec leurs endpoints OpenAI-compatibles. */
export const AI_PROVIDERS: Record<AIProvider, AIProviderConfig> = {
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-3-flash-preview',
    models: ['gemini-3-flash-preview', 'gemini-2.5-flash-preview-05-20', 'gemini-2.5-pro-preview-06-05'],
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1-nano'],
  },
  mistral: {
    id: 'mistral',
    name: 'Mistral AI',
    baseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-small-latest',
    models: ['mistral-small-latest', 'mistral-medium-latest', 'mistral-large-latest'],
  },
};
