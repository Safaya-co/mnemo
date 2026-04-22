import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getDeckById, getCardsByDeck, getDecks, getUser } from '@mnemo/shared/api';
import { getNextReviewDate } from '@mnemo/shared/fsrs';
import { NewCardForm } from './new-card-form';
import { CardsList } from './cards-list';
import { GenerateCardsForm } from './generate-cards-form';
import { VerifyAllButton } from './verify-all-button';
import { ReviewLauncher } from './review-launcher';
import { MockExamLauncher } from './mock-exam-launcher';

export default async function DeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [deck, cards, allDecks, profile, isProRes] = await Promise.all([
    getDeckById(supabase as never, id),
    getCardsByDeck(supabase as never, id),
    user ? getDecks(supabase as never, user.id) : Promise.resolve([]),
    user ? getUser(supabase as never, user.id).catch(() => null) : Promise.resolve(null),
    user ? supabase.rpc('is_pro_user', { p_user_id: user.id }) : Promise.resolve({ data: null }),
  ]);

  if (!deck) notFound();

  const isPro = Boolean(isProRes.data);
  const hasFaculty = Boolean(profile?.faculty);

  const otherDecks = allDecks
    .filter((d) => d.id !== id)
    .map((d) => ({ id: d.id, name: d.name, icon: d.icon }));

  const unverifiedAICardIds = cards
    .filter((c) => c.ai_generated && !c.ai_verified)
    .map((c) => c.id);

  const now = new Date();
  const dueCount = cards.filter((c) => {
    if (!c.fsrs_state || c.fsrs_state.reps === 0) return true;
    return getNextReviewDate(c.fsrs_state).getTime() <= now.getTime();
  }).length;

  return (
    <div className="max-w-4xl mx-auto p-8">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">
          ← Mes decks
        </Link>
      </div>

      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">{deck.name}</h1>
          {deck.subject ? <p className="text-gray-500 text-sm mt-1">{deck.subject}</p> : null}
          <p className="text-gray-400 text-xs mt-1">{cards.length} carte{cards.length !== 1 ? 's' : ''}</p>
        </div>
        {cards.length > 0 ? (
          <div className="flex items-start gap-2">
            <MockExamLauncher
              deckId={id}
              cardCount={cards.length}
              isPro={isPro}
              hasFaculty={hasFaculty}
            />
            <ReviewLauncher deckId={id} dueCount={dueCount} />
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-700">Cartes</h2>
            <VerifyAllButton cardIds={unverifiedAICardIds} />
          </div>
          <CardsList cards={cards} deckId={id} otherDecks={otherDecks} />
        </div>

        <div>
          <h2 className="font-semibold text-gray-700 mb-4">Nouvelle carte</h2>
          <NewCardForm deckId={id} />
          <div className="mt-6">
            <GenerateCardsForm deckId={id} />
          </div>
        </div>
      </div>
    </div>
  );
}
