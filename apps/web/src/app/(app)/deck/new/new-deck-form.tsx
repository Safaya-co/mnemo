'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import type { Route } from 'next';
import { createClient } from '@/lib/supabase/client';
import { createDeck } from '@mnemo/shared/api';

export function NewDeckForm({ userId }: { userId: string }) {
  const router = useRouter();
  const supabase = createClient();
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');

  const { mutate, isPending, error } = useMutation({
    mutationFn: () =>
      createDeck(supabase as never, {
        user_id: userId,
        name: name.trim(),
        subject: subject.trim() || null,
        icon: null,
        color: null,
      }),
    onSuccess: (deck) => router.push(`/deck/${deck.id}` as Route),
  });

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); mutate(); }}
      className="space-y-5"
    >
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Nom du deck *
        </label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex: Anatomie — Membres inférieurs"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          autoFocus
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Matière</label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Ex: Anatomie, Biochimie…"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {error ? (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error.message}
        </p>
      ) : null}

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={!name.trim() || isPending}
          className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {isPending ? 'Création…' : 'Créer le deck'}
        </button>
      </div>
    </form>
  );
}
