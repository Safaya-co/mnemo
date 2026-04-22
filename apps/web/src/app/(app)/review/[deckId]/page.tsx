import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCardsByDeck, getUser } from '@mnemo/shared/api';
import { sortCardsByPriority, selectCatchupCards } from '@mnemo/shared/fsrs';
import { FSRS_DEFAULTS } from '@mnemo/shared/constants';
import { ReviewSession } from './review-session';

type Props = {
  params: Promise<{ deckId: string }>;
  searchParams: Promise<{ limit?: string; cards?: string }>;
};

export default async function ReviewPage({ params, searchParams }: Props) {
  const { deckId } = await params;
  const { limit, cards: cardsParam } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [allCardsRaw, profile] = await Promise.all([
    getCardsByDeck(supabase as never, deckId),
    getUser(supabase as never, user.id).catch(() => null),
  ]);

  const targetRetention =
    typeof profile?.fsrs_params?.['target_retention'] === 'number'
      ? (profile.fsrs_params['target_retention'] as number)
      : undefined;

  // Révision ciblée : si ?cards=id1,id2,... est fourni, filtrer sur cette sélection
  const targetIds = cardsParam
    ? cardsParam.split(',').map((s) => s.trim()).filter(Boolean)
    : null;
  const allCards = targetIds && targetIds.length > 0
    ? allCardsRaw.filter((c) => targetIds.includes(c.id))
    : allCardsRaw;
  const isTargetedReview = Boolean(targetIds && targetIds.length > 0);

  if (allCards.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 text-lg mb-4">Aucune carte dans ce deck.</p>
          <a href={`/deck/${deckId}`} className="text-indigo-600 hover:underline text-sm">
            ← Retour au deck
          </a>
        </div>
      </main>
    );
  }

  const now = new Date();
  const { getNextReviewDate } = await import('@mnemo/shared/fsrs');
  const overdueCount = allCards.filter((c) => {
    if (!c.fsrs_state || c.fsrs_state.reps === 0) return false;
    return getNextReviewDate(c.fsrs_state).getTime() < now.getTime() - 24 * 60 * 60 * 1000;
  }).length;

  // Révision ciblée : on skip le catch-up (l'user a choisi explicitement sa liste)
  const isCatchup = !isTargetedReview && overdueCount > FSRS_DEFAULTS.CATCHUP_MAX_CARDS;
  const fullQueue = isCatchup
    ? selectCatchupCards(allCards, FSRS_DEFAULTS.CATCHUP_MAX_CARDS)
    : sortCardsByPriority(allCards, now);

  // Session configurable : limiter le nombre de cartes si ?limit=N est passé
  const parsedLimit = limit ? parseInt(limit, 10) : null;
  const queue =
    parsedLimit && parsedLimit > 0 && parsedLimit < fullQueue.length
      ? fullQueue.slice(0, parsedLimit)
      : fullQueue;

  return (
    <ReviewSession
      cards={queue}
      deckId={deckId}
      userId={user.id}
      isCatchup={isCatchup}
      {...(targetRetention !== undefined ? { targetRetention } : {})}
    />
  );
}
