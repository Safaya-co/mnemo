import type { SupabaseClient } from './client';
import type { User, UserUpdate } from '../types/index';

export async function getUser(
  client: SupabaseClient,
  userId: string,
): Promise<User> {
  const { data, error } = await client
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data as User;
}

export async function updateUser(
  client: SupabaseClient,
  userId: string,
  update: UserUpdate,
): Promise<User> {
  const { data, error } = await client
    .from('users')
    .update(update)
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data as User;
}
