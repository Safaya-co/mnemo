'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { deleteCard, updateCard, verifyAICard } from '@mnemo/shared/api';
import type { Card } from '@mnemo/shared/types';

export function CardItem({ card }: { card: Card }) {
  const router = useRouter();
  const supabase = createClient();
  const [editing, setEditing] = useState(false);
  const [front, setFront] = useState(card.front);
  const [back, setBack] = useState(card.back);

  const { mutate: remove, isPending: deleting } = useMutation({
    mutationFn: () => deleteCard(supabase as never, card.id),
    onSuccess: () => router.refresh(),
  });

  const { mutate: save, isPending: saving } = useMutation({
    mutationFn: () =>
      updateCard(supabase as never, card.id, {
        front: front.trim(),
        back: back.trim(),
      }),
    onSuccess: () => {
      setEditing(false);
      router.refresh();
    },
  });

  const { mutate: verify, isPending: verifying } = useMutation({
    mutationFn: () => verifyAICard(supabase as never, card.id),
    onSuccess: () => router.refresh(),
  });

  const cancel = () => {
    setFront(card.front);
    setBack(card.back);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="bg-white border border-blue-300 rounded-xl p-4 space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Recto</label>
          <textarea
            rows={2}
            value={front}
            onChange={(e) => setFront(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Verso</label>
          <textarea
            rows={2}
            value={back}
            onChange={(e) => setBack(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => save()}
            disabled={!front.trim() || !back.trim() || saving}
            className="text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg disabled:opacity-50 transition-colors"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
          <button
            onClick={cancel}
            disabled={saving}
            className="text-xs text-gray-500 hover:text-gray-700 px-3 py-1.5 transition-colors"
          >
            Annuler
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 group">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900">{card.front}</p>
          <p className="text-sm text-gray-500 mt-1">{card.back}</p>
          {card.ai_generated && !card.ai_verified ? (
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-block text-xs bg-amber-50 text-amber-600 border border-amber-200 rounded px-2 py-0.5">
                IA — à vérifier
              </span>
              <button
                onClick={() => verify()}
                disabled={verifying}
                className="text-xs text-green-600 hover:text-green-800 font-medium transition-colors disabled:opacity-50"
              >
                {verifying ? '…' : '✓ Valider'}
              </button>
            </div>
          ) : null}
        </div>
        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            onClick={() => setEditing(true)}
            className="text-xs text-gray-400 hover:text-blue-600 transition-colors"
          >
            Modifier
          </button>
          <button
            onClick={() => remove()}
            disabled={deleting}
            className="text-xs text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50"
          >
            {deleting ? '…' : 'Supprimer'}
          </button>
        </div>
      </div>
    </div>
  );
}
