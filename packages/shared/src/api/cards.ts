import type { SupabaseClient } from './client';
import type { Card, CardInsert, CardUpdate } from '../types/index';

export async function getCards(client: SupabaseClient, userId: string): Promise<Card[]> {
  const { data, error } = await client
    .from('cards')
    .select('*, decks!inner(user_id)')
    .eq('decks.user_id', userId);

  if (error) throw error;
  return data as Card[];
}

export async function getCardsByDeck(client: SupabaseClient, deckId: string): Promise<Card[]> {
  const { data, error } = await client
    .from('cards')
    .select('*')
    .eq('deck_id', deckId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data as Card[];
}

export async function createCard(client: SupabaseClient, card: CardInsert): Promise<Card> {
  const { data, error } = await client.from('cards').insert(card).select().single();

  if (error) throw error;
  return data as Card;
}

export async function updateCard(
  client: SupabaseClient,
  cardId: string,
  updates: CardUpdate,
): Promise<Card> {
  const { data, error } = await client
    .from('cards')
    .update(updates)
    .eq('id', cardId)
    .select()
    .single();

  if (error) throw error;
  return data as Card;
}

export async function deleteCard(client: SupabaseClient, cardId: string): Promise<void> {
  const { error } = await client.from('cards').delete().eq('id', cardId);
  if (error) throw error;
}

export async function deleteCards(client: SupabaseClient, cardIds: string[]): Promise<void> {
  if (cardIds.length === 0) return;
  const { error } = await client.from('cards').delete().in('id', cardIds);
  if (error) throw error;
}

export async function moveCardsToDeck(
  client: SupabaseClient,
  cardIds: string[],
  targetDeckId: string,
): Promise<void> {
  if (cardIds.length === 0) return;
  const { error } = await client
    .from('cards')
    .update({ deck_id: targetDeckId })
    .in('id', cardIds);
  if (error) throw error;
}
