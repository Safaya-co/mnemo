import type { SupabaseClient } from './client.js';
import type { Review, ReviewInsert } from '../types/index.js';

export async function createReview(
  client: SupabaseClient,
  review: ReviewInsert,
): Promise<Review> {
  const { data, error } = await client.from('reviews').insert(review).select().single();

  if (error) throw error;
  return data as Review;
}

export async function getReviewHistory(
  client: SupabaseClient,
  userId: string,
  limit = 100,
): Promise<Review[]> {
  const { data, error } = await client
    .from('reviews')
    .select('*')
    .eq('user_id', userId)
    .order('reviewed_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data as Review[];
}
