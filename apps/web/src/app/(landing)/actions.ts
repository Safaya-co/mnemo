'use server';

import { createClient } from '@/lib/supabase/server';

export type WaitlistResult =
  | { ok: true }
  | { ok: false; error: string };

export async function joinWaitlist(formData: FormData): Promise<WaitlistResult> {
  const rawEmail = formData.get('email');
  const source = (formData.get('source') as string | null) ?? 'landing';

  if (typeof rawEmail !== 'string') {
    return { ok: false, error: 'Email invalide.' };
  }

  const email = rawEmail.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(email)) {
    return { ok: false, error: 'Adresse email invalide.' };
  }

  const supabase = await createClient();
  const { error } = await (supabase as never as {
    from: (table: string) => {
      insert: (row: { email: string; source: string }) => Promise<{ error: { code?: string } | null }>;
    };
  })
    .from('waitlist')
    .insert({ email, source });

  if (error) {
    if (error.code === '23505') {
      return { ok: true };
    }
    return { ok: false, error: 'Impossible d\'enregistrer votre email. Réessayez.' };
  }

  return { ok: true };
}
