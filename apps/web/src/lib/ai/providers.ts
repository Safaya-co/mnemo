/**
 * Configuration des providers IA.
 * Gemini utilise l'API native (les clés AQ. ne marchent pas avec l'endpoint OpenAI-compatible).
 * OpenAI et Mistral utilisent le format chat/completions standard.
 */

export type ProviderConfig = {
  id: string;
  baseUrl: string;
  defaultModel: string;
};

export const PROVIDERS: Record<string, ProviderConfig> = {
  gemini: {
    id: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-3-flash-preview',
  },
  openai: {
    id: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
  },
  mistral: {
    id: 'mistral',
    baseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-small-latest',
  },
};

export type GeneratedCard = {
  type: 'basic' | 'cloze';
  front: string;
  back: string;
  source_text?: string;
};

const SYSTEM_PROMPT = `Tu es un expert en création de flashcards pour étudiants en médecine et en sciences.
À partir du texte fourni, génère des flashcards de haute qualité.

Règles :
- Chaque flashcard a un "front" (question concise) et un "back" (réponse courte mais complète).
- Chaque flashcard a un "source_text" : un extrait EXACT (1-2 phrases) du texte source d'où provient la carte. Ancre chaque carte dans son passage d'origine.
- Les questions doivent tester un concept unique et être formulées clairement.
- Utilise le type "basic" pour les questions/réponses classiques.
- Utilise le type "cloze" pour les textes à trous : le front contient le texte avec {{c1::mot_caché}} et le back contient le mot caché.
- Génère entre 5 et 20 flashcards selon la quantité de contenu.
- Tout le contenu doit être en français.
- Ne génère JAMAIS de doublons.
- Privilégie les informations factuelles, les définitions, les mécanismes et les classifications.

Tu dois répondre UNIQUEMENT avec un objet JSON valide, sans texte avant ni après :
{
  "cards": [
    { "type": "basic", "front": "Question ?", "back": "Réponse.", "source_text": "Extrait du cours d'origine." },
    { "type": "cloze", "front": "Le {{c1::cœur}} est un organe musculaire creux.", "back": "cœur", "source_text": "Le cœur est un organe musculaire creux situé dans le médiastin." }
  ]
}`;

/**
 * Appelle Gemini via le service Python proxy (SDK google-genai, gère les clés AQ.).
 * Fallback sur l'API REST native si le proxy n'est pas disponible.
 */
async function callGemini(
  apiKey: string,
  content: string,
  model: string,
  cardCount?: number,
): Promise<{ cards: GeneratedCard[]; model: string }> {
  const proxyUrl = process.env['GEMINI_PROXY_URL'] ?? 'http://localhost:8100';

  const response = await fetch(`${proxyUrl}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content,
      model,
      system_prompt: SYSTEM_PROMPT,
      temperature: 0.3,
      card_count: cardCount ?? null,
    }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({ detail: response.statusText }));
    const detail = (body as Record<string, string>)['detail'] ?? `HTTP ${response.status}`;
    throw new Error(`Provider gemini error (${response.status}): ${detail}`);
  }

  const data = await response.json() as { cards: GeneratedCard[]; model: string };
  if (!data.cards || data.cards.length === 0) {
    throw new Error('Aucune carte valide générée par Gemini');
  }

  return data;
}

/**
 * JSON Schema imposé à OpenAI/Mistral via structured output.
 * Garantit le format exact { cards: [{ type, front, back, source_text }] }.
 */
const CARDS_JSON_SCHEMA = {
  type: 'json_schema' as const,
  json_schema: {
    name: 'flashcards',
    strict: true,
    schema: {
      type: 'object',
      properties: {
        cards: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', enum: ['basic', 'cloze'] },
              front: { type: 'string' },
              back: { type: 'string' },
              source_text: { type: 'string' },
            },
            required: ['type', 'front', 'back', 'source_text'],
            additionalProperties: false,
          },
        },
      },
      required: ['cards'],
      additionalProperties: false,
    },
  },
};

/**
 * Appelle un provider OpenAI-compatible (OpenAI, Mistral) avec structured output.
 */
async function callOpenAICompatible(
  provider: ProviderConfig,
  apiKey: string,
  content: string,
  model: string,
  cardCount?: number,
): Promise<{ cards: GeneratedCard[]; model: string }> {
  const userPrompt = cardCount
    ? `Génère exactement ${cardCount} flashcards à partir du texte suivant :\n\n${content}`
    : `Génère des flashcards à partir du texte suivant :\n\n${content}`;

  const response = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
      response_format: CARDS_JSON_SCHEMA,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Provider ${provider.id} error (${response.status}): ${body}`);
  }

  const data = await response.json();
  const text: string = data.choices?.[0]?.message?.content ?? '';

  return { cards: parseCards(text), model };
}

/**
 * Parse et valide les cartes générées depuis le JSON brut.
 */
function parseCards(text: string): GeneratedCard[] {
  const parsed = JSON.parse(text);
  if (!parsed.cards || !Array.isArray(parsed.cards)) {
    throw new Error('Réponse IA invalide : le champ "cards" est manquant ou mal formé');
  }

  const cards: GeneratedCard[] = parsed.cards
    .filter(
      (c: Record<string, unknown>) =>
        c &&
        typeof c['front'] === 'string' &&
        typeof c['back'] === 'string' &&
        (c['type'] === 'basic' || c['type'] === 'cloze'),
    )
    .map((c: Record<string, string>) => ({
      type: c['type'] as 'basic' | 'cloze',
      front: c['front']!.trim(),
      back: c['back']!.trim(),
      ...(typeof c['source_text'] === 'string' && c['source_text'].trim()
        ? { source_text: c['source_text'].trim() }
        : {}),
    }));

  if (cards.length === 0) {
    throw new Error('Aucune carte valide générée par le modèle IA');
  }

  return cards;
}

/**
 * Appelle le provider IA approprié et retourne les cartes générées.
 */
export async function callProvider(
  provider: ProviderConfig,
  apiKey: string,
  content: string,
  model?: string,
  cardCount?: number,
): Promise<{ cards: GeneratedCard[]; model: string }> {
  const selectedModel = model ?? provider.defaultModel;

  if (provider.id === 'gemini') {
    return callGemini(apiKey, content, selectedModel, cardCount);
  }

  return callOpenAICompatible(provider, apiKey, content, selectedModel, cardCount);
}
