import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCardsByDeck } from '@mnemo/shared/api';
import { sortCardsByPriority, selectCatchupCards } from '@mnemo/shared/fsrs';
import { FSRS_DEFAULTS } from '@mnemo/shared/constants';
import { ReviewSession } from './review-session';

type Props = {
  params: Promise<{ deckId: string }>;
};

export default async function ReviewPage({ params }: Props) {
  const { deckId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const allCards = await getCardsByDeck(supabase as never, deckId);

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

  const isCatchup = overdueCount > FSRS_DEFAULTS.CATCHUP_MAX_CARDS;
  const queue = isCatchup
    ? selectCatchupCards(allCards, FSRS_DEFAULTS.CATCHUP_MAX_CARDS)
    : sortCardsByPriority(allCards, now);

  return (
    <ReviewSession
      cards={queue}
      deckId={deckId}
      userId={user.id}
      isCatchup={isCatchup}
    />
  );
}
