import type { SupabaseClient } from './client.js';
import type { Session, SessionInsert } from '../types/index.js';

export async function createSession(
  client: SupabaseClient,
  session: SessionInsert,
): Promise<Session> {
  const { data, error } = await client.from('sessions').insert(session).select().single();

  if (error) throw error;
  return data as Session;
}

export async function endSession(
  client: SupabaseClient,
  sessionId: string,
  cardsReviewed: number,
  cardsCorrect: number,
): Promise<Session> {
  const { data, error } = await client
    .from('sessions')
    .update({
      ended_at: new Date().toISOString(),
      cards_reviewed: cardsReviewed,
      cards_correct: cardsCorrect,
    })
    .eq('id', sessionId)
    .select()
    .single();

  if (error) throw error;
  return data as Session;
}
