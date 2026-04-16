import type { SupabaseClient } from './client';
import type {
  AIProvider,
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
  const { data, error } = await client.functions.invoke(`manage-api-keys?id=${keyId}`, {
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
