import Link from 'next/link';
import type { Route } from 'next';
import { createClient } from '@/lib/supabase/server';
import { getDecks, getUser, getCards, getReviewHistory, getSessionHistory } from '@mnemo/shared/api';
import { calculateStreak, calculateMasteryPercent } from '@mnemo/shared/utils';
import { getNextReviewDate } from '@mnemo/shared/fsrs';
import { DeckActions } from './deck-actions';
import type { Deck, Card } from '@mnemo/shared/types';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();
  if (!authUser) return null;

  let decks, allCards, reviews, sessions, profile;
  try {
    [decks, allCards, reviews, sessions, profile] = await Promise.all([
      getDecks(supabase as never, authUser.id),
      getCards(supabase as never, authUser.id),
      getReviewHistory(supabase as never, authUser.id, 500),
      getSessionHistory(supabase as never, authUser.id, 30),
      getUser(supabase as never, authUser.id).catch(() => null),
    ]);
  } catch {
    const { redirect } = await import('next/navigation');
    redirect('/login');
  }

  const reviewDates = reviews.map((r) => new Date(r.reviewed_at));
  const streak = calculateStreak(reviewDates);
  const mastery = calculateMasteryPercent(allCards);

  const now = new Date();
  const dueCount = allCards.filter((c) => {
    if (!c.fsrs_state || c.fsrs_state.reps === 0) return true;
    return getNextReviewDate(c.fsrs_state).getTime() <= now.getTime();
  }).length;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todaySessions = sessions.filter((s) => new Date(s.started_at).getTime() >= todayStart.getTime());
  const todayReviewed = todaySessions.reduce((sum, s) => sum + s.cards_reviewed, 0);
  const dailyGoal = profile?.daily_goal ?? 20;

  return (
    <div className="max-w-5xl mx-auto p-8">
      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <StatCard icon="🔥" label="Streak" value={`${streak} jour${streak > 1 ? 's' : ''}`} />
        <StatCard icon="📚" label="À réviser" value={`${dueCount}`} accent={dueCount > 0} />
        <StatCard icon="✅" label="Aujourd'hui" value={`${todayReviewed}/${dailyGoal}`} />
        <StatCard icon="⭐" label="Maîtrise" value={`${mastery}%`} />
      </div>

      {/* Daily progress bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">Objectif du jour</span>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-gray-500">{todayReviewed}/{dailyGoal} cartes</span>
            <Link
              href={'/settings' as Route}
              className="text-xs text-indigo-600 hover:text-indigo-800 transition-colors"
            >
              Modifier
            </Link>
          </div>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-3">
          <div
            className="bg-indigo-500 rounded-full h-3 transition-all duration-500"
            style={{ width: `${Math.min(100, (todayReviewed / dailyGoal) * 100)}%` }}
          />
        </div>
        {todayReviewed >= dailyGoal ? (
          <p className="text-sm text-emerald-600 font-medium mt-2">Objectif atteint, bravo !</p>
        ) : null}
      </div>

      {/* Decks section */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Mes decks</h2>
        <Link
          href={'/deck/new' as Route}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          + Nouveau deck
        </Link>
      </div>

      {decks.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-lg">Aucun deck pour l'instant.</p>
          <p className="text-sm mt-1">Crée ton premier deck pour commencer à réviser.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {decks.map((deck) => (
            <DeckCard key={deck.id} deck={deck} cards={allCards.filter((c) => c.deck_id === deck.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, accent }: { icon: string; label: string; value: string; accent?: boolean }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg">{icon}</span>
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</span>
      </div>
      <p className={`text-xl font-bold ${accent ? 'text-indigo-600' : 'text-gray-900'}`}>{value}</p>
    </div>
  );
}

function DeckCard({ deck, cards }: { deck: Deck; cards: Card[] }) {
  const now = new Date();
  const dueCount = cards.filter((c) => {
    if (!c.fsrs_state || c.fsrs_state.reps === 0) return true;
    return getNextReviewDate(c.fsrs_state).getTime() <= now.getTime();
  }).length;
  const mastery = calculateMasteryPercent(cards);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 hover:border-indigo-300 transition-colors group">
      <Link href={`/deck/${deck.id}` as Route} className="block mb-3">
        <h3 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors">
          {deck.name}
        </h3>
        {deck.subject ? (
          <p className="text-sm text-gray-500 mt-0.5">{deck.subject}</p>
        ) : null}
      </Link>

      <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
        <span>{cards.length} carte{cards.length > 1 ? 's' : ''}</span>
        {dueCount > 0 ? (
          <span className="text-indigo-600 font-medium">{dueCount} à réviser</span>
        ) : (
          <span className="text-emerald-600">À jour ✓</span>
        )}
        <span>{mastery}% maîtrisé</span>
      </div>

      <div className="w-full bg-gray-100 rounded-full h-1.5 mb-3">
        <div className="bg-emerald-500 rounded-full h-1.5" style={{ width: `${mastery}%` }} />
      </div>

      <div className="flex items-center gap-3">
        {dueCount > 0 ? (
          <Link
            href={`/review/${deck.id}` as Route}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            Réviser ({dueCount})
          </Link>
        ) : (
          <span className="text-xs text-gray-400">Rien à réviser</span>
        )}
        <DeckActions deckId={deck.id} />
      </div>
    </div>
  );
}
