import type { SupabaseClient } from './client';
import type {
  UserAPIKey,
  UserAPIKeyInsert,
  GenerateCardsRequest,
  GenerateCardsResponse,
} from '../types/ai';
import type { Card } from '../types/card';

// ---------------------------------------------------------------------------
// Génération de cartes IA
// ---------------------------------------------------------------------------

/** Appelle l'Edge Function generate-cards. */
export async function generateCards(
  client: SupabaseClient,
  request: GenerateCardsRequest,
): Promise<GenerateCardsResponse & { cards: Card[] }> {
  const { data, error } = await client.functions.invoke('generate-cards', {
    body: request,
  });

  if (error) throw error;
  return data as GenerateCardsResponse & { cards: Card[] };
}

// ---------------------------------------------------------------------------
// Usage IA (freemium gate)
// ---------------------------------------------------------------------------

export type AICardsUsage = {
  used: number;
  limit: number;
  remaining: number;
  byDeck: { deck_id: string; count: number }[];
};

/** Retourne le nombre de cartes IA générées ce mois-ci pour un user + la limite freemium. */
export async function getAICardsUsage(
  client: SupabaseClient,
  userId: string,
  limit: number,
): Promise<AICardsUsage> {
  const [totalRes, byDeckRes] = await Promise.all([
    client.rpc('count_ai_cards_this_month', { p_user_id: userId }),
    client.rpc('count_ai_cards_by_deck_this_month', { p_user_id: userId }),
  ]);

  if (totalRes.error) throw totalRes.error;
  if (byDeckRes.error) throw byDeckRes.error;

  const used = (totalRes.data as number | null) ?? 0;
  const byDeck = (byDeckRes.data as { deck_id: string; count: number }[] | null) ?? [];

  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
    byDeck,
  };
}

// ---------------------------------------------------------------------------
// CRUD clés API utilisateurs
// ---------------------------------------------------------------------------

/** Liste les clés API de l'utilisateur connecté. */
export async function getUserAPIKeys(client: SupabaseClient): Promise<UserAPIKey[]> {
  const { data, error } = await client.functions.invoke('manage-api-keys', {
    method: 'GET',
  });

  if (error) throw error;
  return (data as { keys: UserAPIKey[] }).keys;
}

/** Sauvegarde (ou met à jour) une clé API. Teste la clé avant de la sauvegarder. */
export async function saveUserAPIKey(
  client: SupabaseClient,
  input: UserAPIKeyInsert,
): Promise<UserAPIKey> {
  const { data, error } = await client.functions.invoke('manage-api-keys', {
    body: input,
  });

  if (error) throw error;
  return (data as { key: UserAPIKey }).key;
}

/** Supprime une clé API. */
export async function deleteUserAPIKey(
  client: SupabaseClient,
  keyId: string,
): Promise<void> {
  const { error } = await client.functions.invoke(`manage-api-keys?id=${keyId}`, {
    method: 'DELETE',
  });

  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Validation de cartes IA
// ---------------------------------------------------------------------------

/** Marque une carte IA comme vérifiée. */
export async function verifyAICard(
  client: SupabaseClient,
  cardId: string,
): Promise<Card> {
  const { data, error } = await client
    .from('cards')
    .update({ ai_verified: true })
    .eq('id', cardId)
    .select()
    .single();

  if (error) throw error;
  return data as Card;
}

/** Marque plusieurs cartes IA comme vérifiées en batch. */
export async function verifyAICardsBatch(
  client: SupabaseClient,
  cardIds: string[],
): Promise<void> {
  const { error } = await client
    .from('cards')
    .update({ ai_verified: true })
    .in('id', cardIds);

  if (error) throw error;
}
