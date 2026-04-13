import type { SupabaseClient } from './client.js';
import type { Deck, DeckInsert, DeckUpdate } from '../types/index.js';

export async function getDecks(client: SupabaseClient, userId: string): Promise<Deck[]> {
  const { data, error } = await client
    .from('decks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as Deck[];
}

export async function getDeckById(client: SupabaseClient, deckId: string): Promise<Deck | null> {
  const { data, error } = await client.from('decks').select('*').eq('id', deckId).single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw error;
  }
  return data as Deck;
}

export async function createDeck(client: SupabaseClient, deck: DeckInsert): Promise<Deck> {
  const { data, error } = await client.from('decks').insert(deck).select().single();

  if (error) throw error;
  return data as Deck;
}

export async function updateDeck(
  client: SupabaseClient,
  deckId: string,
  updates: DeckUpdate,
): Promise<Deck> {
  const { data, error } = await client
    .from('decks')
    .update(updates)
    .eq('id', deckId)
    .select()
    .single();

  if (error) throw error;
  return data as Deck;
}

export async function deleteDeck(client: SupabaseClient, deckId: string): Promise<void> {
  const { error } = await client.from('decks').delete().eq('id', deckId);
  if (error) throw error;
}
