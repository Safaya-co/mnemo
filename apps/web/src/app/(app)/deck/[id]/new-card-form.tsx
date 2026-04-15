'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { createCard } from '@mnemo/shared/api';

export function NewCardForm({ deckId }: { deckId: string }) {
  const router = useRouter();
  const supabase = createClient();
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  const { mutate, isPending, error, isSuccess } = useMutation({
    mutationFn: () =>
      createCard(supabase as never, {
        deck_id: deckId,
        type: 'basic',
        front: front.trim(),
        back: back.trim(),
        ai_generated: false,
        ai_verified: false,
      }),
    onSuccess: () => {
      setFront('');
      setBack('');
      router.refresh();
    },
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); mutate(); }} className="space-y-3">
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Recto *</label>
        <textarea
          required
          rows={3}
          value={front}
          onChange={(e) => setFront(e.target.value)}
          placeholder="Question ou terme"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Verso *</label>
        <textarea
          required
          rows={3}
          value={back}
          onChange={(e) => setBack(e.target.value)}
          placeholder="Réponse ou définition"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {error ? (
        <p className="text-xs text-red-600">{error.message}</p>
      ) : null}
      {isSuccess ? (
        <p className="text-xs text-green-600">Carte ajoutée ✓</p>
      ) : null}

      <button
        type="submit"
        disabled={!front.trim() || !back.trim() || isPending}
        className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 transition-colors"
      >
        {isPending ? 'Ajout…' : 'Ajouter la carte'}
      </button>
    </form>
  );
}
