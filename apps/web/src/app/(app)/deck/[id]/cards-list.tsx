'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { deleteCards, moveCardsToDeck } from '@mnemo/shared/api';
import type { Card } from '@mnemo/shared/types';
import { CardItem } from './card-item';

type DeckSummary = { id: string; name: string; icon: string | null };

export function CardsList({
  cards,
  deckId,
  otherDecks = [],
}: {
  cards: Card[];
  deckId: string;
  otherDecks?: DeckSummary[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const selectedCount = selectedIds.size;
  const allSelected = cards.length > 0 && selectedCount === cards.length;

  const toggleSelect = useCallback((cardId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) {
        next.delete(cardId);
      } else {
        next.add(cardId);
      }
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(cards.map((c) => c.id)));
  }, [cards]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const exitSelectionMode = useCallback(() => {
    setSelectedIds(new Set());
    setSelectionMode(false);
  }, []);

  const { mutate: bulkDelete, isPending: deleting } = useMutation({
    mutationFn: () => deleteCards(supabase as never, Array.from(selectedIds)),
    onSuccess: () => {
      exitSelectionMode();
      router.refresh();
    },
  });

  const { mutate: bulkMove, isPending: moving } = useMutation({
    mutationFn: (targetDeckId: string) =>
      moveCardsToDeck(supabase as never, Array.from(selectedIds), targetDeckId),
    onSuccess: () => {
      exitSelectionMode();
      router.refresh();
    },
  });

  const handleBulkDelete = () => {
    if (selectedCount === 0) return;
    const confirmed = window.confirm(
      `Supprimer ${selectedCount} carte${selectedCount > 1 ? 's' : ''} ? Cette action est irréversible.`,
    );
    if (confirmed) bulkDelete();
  };

  const handleMoveChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const targetDeckId = e.target.value;
    e.target.value = '';
    if (!targetDeckId || selectedCount === 0) return;
    const target = otherDecks.find((d) => d.id === targetDeckId);
    if (!target) return;
    const confirmed = window.confirm(
      `Déplacer ${selectedCount} carte${selectedCount > 1 ? 's' : ''} vers « ${target.name} » ?`,
    );
    if (confirmed) bulkMove(targetDeckId);
  };

  const handleReviewSelection = () => {
    if (selectedCount === 0) return;
    const ids = Array.from(selectedIds).join(',');
    router.push(`/review/${deckId}?cards=${ids}`);
  };

  if (cards.length === 0) {
    return <p className="text-gray-400 text-sm">Aucune carte. Ajoute ta première carte →</p>;
  }

  return (
    <div className="space-y-3">
      {/* Toolbar : entrer en mode sélection */}
      {!selectionMode ? (
        <div className="flex justify-end">
          <button
            onClick={() => setSelectionMode(true)}
            className="text-xs text-gray-500 hover:text-indigo-600 transition-colors"
          >
            Sélectionner
          </button>
        </div>
      ) : null}

      {/* Barre d'action en mode sélection */}
      {selectionMode ? (
        <div className="sticky top-0 z-10 bg-white border border-indigo-200 rounded-xl p-3 shadow-sm flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium text-gray-700">
            {selectedCount > 0
              ? `${selectedCount} carte${selectedCount > 1 ? 's' : ''} sélectionnée${selectedCount > 1 ? 's' : ''}`
              : 'Aucune carte sélectionnée'}
          </span>

          <div className="flex gap-2 items-center">
            <button
              onClick={allSelected ? clearSelection : selectAll}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
            >
              {allSelected ? 'Tout désélectionner' : 'Tout sélectionner'}
            </button>
          </div>

          <div className="flex-1" />

          <button
            onClick={handleReviewSelection}
            disabled={selectedCount === 0 || deleting || moving}
            className="text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
          >
            Réviser{selectedCount > 0 ? ` (${selectedCount})` : ''}
          </button>

          {otherDecks.length > 0 ? (
            <select
              onChange={handleMoveChange}
              disabled={selectedCount === 0 || moving || deleting}
              defaultValue=""
              className="text-xs font-medium text-indigo-700 bg-white border border-indigo-300 hover:border-indigo-500 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              aria-label="Déplacer vers un autre deck"
            >
              <option value="" disabled>
                {moving ? 'Déplacement…' : 'Déplacer vers…'}
              </option>
              {otherDecks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.icon ? `${d.icon} ` : ''}
                  {d.name}
                </option>
              ))}
            </select>
          ) : null}

          <button
            onClick={handleBulkDelete}
            disabled={selectedCount === 0 || deleting || moving}
            className="text-xs font-medium text-white bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
          >
            {deleting
              ? 'Suppression…'
              : `Supprimer${selectedCount > 0 ? ` (${selectedCount})` : ''}`}
          </button>
          <button
            onClick={exitSelectionMode}
            disabled={deleting || moving}
            className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1.5 transition-colors"
          >
            Annuler
          </button>
        </div>
      ) : null}

      {/* Liste des cartes */}
      <div className="space-y-3">
        {cards.map((card) => (
          <CardItem
            key={card.id}
            card={card}
            selectionMode={selectionMode}
            selected={selectedIds.has(card.id)}
            onToggleSelect={toggleSelect}
          />
        ))}
      </div>

    </div>
  );
}
