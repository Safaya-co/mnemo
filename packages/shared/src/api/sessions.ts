import type { SupabaseClient } from './client';
import type { Session, SessionInsert } from '../types/index';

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

export async function getSessionHistory(
  client: SupabaseClient,
  userId: string,
  limit = 30,
): Promise<Session[]> {
  const { data, error } = await client
    .from('sessions')
    .select('*')
    .eq('user_id', userId)
    .order('started_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data as Session[];
}
