import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getDeckById, getCardsByDeck } from '@mnemo/shared/api';
import { NewCardForm } from './new-card-form';
import type { Card } from '@mnemo/shared/types';

export default async function DeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [deck, cards] = await Promise.all([
    getDeckById(supabase as never, id),
    getCardsByDeck(supabase as never, id),
  ]);

  if (!deck) notFound();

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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <h2 className="font-semibold text-gray-700 mb-4">Cartes</h2>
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
        </div>
      </div>
    </div>
  );
}

function CardItem({ card }: { card: Card }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <p className="text-sm font-medium text-gray-900">{card.front}</p>
      <p className="text-sm text-gray-500 mt-1">{card.back}</p>
      {card.ai_generated && !card.ai_verified ? (
        <span className="inline-block mt-2 text-xs bg-amber-50 text-amber-600 border border-amber-200 rounded px-2 py-0.5">
          IA — à vérifier
        </span>
      ) : null}
    </div>
  );
}
