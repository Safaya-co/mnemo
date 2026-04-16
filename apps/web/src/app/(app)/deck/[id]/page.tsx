import Link from 'next/link';
import type { Route } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getDeckById, getCardsByDeck } from '@mnemo/shared/api';
import { NewCardForm } from './new-card-form';
import { CardItem } from './card-item';
import { GenerateCardsForm } from './generate-cards-form';
import { VerifyAllButton } from './verify-all-button';

export default async function DeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [deck, cards] = await Promise.all([
    getDeckById(supabase as never, id),
    getCardsByDeck(supabase as never, id),
  ]);

  if (!deck) notFound();

  const unverifiedAICardIds = cards
    .filter((c) => c.ai_generated && !c.ai_verified)
    .map((c) => c.id);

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
          <Link
            href={`/review/${id}` as Route}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            Réviser
          </Link>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-700">Cartes</h2>
            <VerifyAllButton cardIds={unverifiedAICardIds} />
          </div>
          {cards.length === 0 ? (
            <p className="text-gray-400 text-sm">Aucune carte. Ajoute ta première carte →</p>
          ) : (
            <div className="space-y-3">
              {cards.map((card) => <CardItem key={card.id} card={card} />)}
            </div>
          )}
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
