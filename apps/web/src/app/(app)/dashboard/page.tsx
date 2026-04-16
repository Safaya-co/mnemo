import Link from 'next/link';
import type { Route } from 'next';
import { createClient } from '@/lib/supabase/server';
import { getDecks } from '@mnemo/shared/api';
import { DeckActions } from './deck-actions';
import type { Deck } from '@mnemo/shared/types';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const decks = user ? await getDecks(supabase as never, user.id) : [];

  return (
    <div className="max-w-4xl mx-auto p-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">Mes decks</h1>
        <Link
          href={'/deck/new' as Route}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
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
            <DeckCard key={deck.id} deck={deck} />
          ))}
        </div>
      )}
    </div>
  );
}

function DeckCard({ deck }: { deck: Deck }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-300 transition-colors group">
      <Link href={`/deck/${deck.id}` as Route} className="block mb-3">
        <h2 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
          {deck.name}
        </h2>
        {deck.subject ? (
          <p className="text-sm text-gray-500 mt-0.5">{deck.subject}</p>
        ) : null}
      </Link>
      <div className="flex items-center gap-3">
        <Link
          href={`/review/${deck.id}` as Route}
          className="text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
        >
          Réviser
        </Link>
        <DeckActions deckId={deck.id} />
      </div>
    </div>
  );
}
