/**
 * Configuration des providers IA (OpenAI-compatible endpoints).
 * Tous les providers supportent le format chat/completions OpenAI.
 */

export type ProviderConfig = {
  id: string;
  baseUrl: string;
  defaultModel: string;
};

export const PROVIDERS: Record<string, ProviderConfig> = {
  gemini: {
    id: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-2.0-flash',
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
};

const SYSTEM_PROMPT = `Tu es un expert en création de flashcards pour étudiants en médecine et en sciences.
À partir du texte fourni, génère des flashcards de haute qualité.

Règles :
- Chaque flashcard a un "front" (question concise) et un "back" (réponse courte mais complète).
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
    { "type": "basic", "front": "Question ?", "back": "Réponse." },
    { "type": "cloze", "front": "Le {{c1::cœur}} est un organe musculaire creux.", "back": "cœur" }
  ]
}`;

/**
 * Appelle un provider IA via l'API OpenAI-compatible et retourne les cartes générées.
 */
export async function callProvider(
  provider: ProviderConfig,
  apiKey: string,
  content: string,
  model?: string,
  cardCount?: number,
): Promise<{ cards: GeneratedCard[]; model: string }> {
  const selectedModel = model ?? provider.defaultModel;

  const userPrompt = cardCount
    ? `Génère exactement ${cardCount} flashcards à partir du texte suivant :\n\n${content}`
    : `Génère des flashcards à partir du texte suivant :\n\n${content}`;

  const response = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: selectedModel,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Provider ${provider.id} error (${response.status}): ${body}`);
  }

  const data = await response.json();
  const messageContent: string = data.choices?.[0]?.message?.content ?? '';

  const parsed = JSON.parse(messageContent);
  if (!parsed.cards || !Array.isArray(parsed.cards)) {
    throw new Error('Réponse IA invalide : le champ "cards" est manquant ou mal formé');
  }

  // Valider et nettoyer chaque carte
  const cards: GeneratedCard[] = parsed.cards
    .filter(
      (c: Record<string, unknown>) =>
        c &&
        typeof c.front === 'string' &&
        typeof c.back === 'string' &&
        (c.type === 'basic' || c.type === 'cloze'),
    )
    .map((c: Record<string, string>) => ({
      type: c.type as 'basic' | 'cloze',
      front: c.front.trim(),
      back: c.back.trim(),
    }));

  if (cards.length === 0) {
    throw new Error('Aucune carte valide générée par le modèle IA');
  }

  return { cards, model: selectedModel };
}
