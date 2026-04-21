import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { FREEMIUM_LIMITS } from '@mnemo/shared/constants';

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const [totalRes, byDeckRes, isProRes] = await Promise.all([
    supabase.rpc('count_ai_cards_this_month', { p_user_id: user.id }),
    supabase.rpc('count_ai_cards_by_deck_this_month', { p_user_id: user.id }),
    supabase.rpc('is_pro_user', { p_user_id: user.id }),
  ]);

  if (totalRes.error) {
    return NextResponse.json({ error: totalRes.error.message }, { status: 500 });
  }

  const used = (totalRes.data as number | null) ?? 0;
  const isPro = Boolean(isProRes.data);
  const limit = isPro ? -1 : FREEMIUM_LIMITS.AI_CARDS_PER_MONTH;
  const byDeck =
    (byDeckRes.data as { deck_id: string; count: number }[] | null) ?? [];

  return NextResponse.json({
    used,
    limit,
    remaining: isPro ? -1 : Math.max(0, limit - used),
    isPro,
    byDeck,
  });
}
