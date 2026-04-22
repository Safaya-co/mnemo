'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Route } from 'next';

export function GenerateNewExamButton({
  deckId,
  enoughCards,
}: {
  deckId: string;
  enoughCards: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/mock-exams/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deck_id: deckId, question_count: 20 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Erreur génération');
      router.push(`/mock-exam/${data.exam_id}` as Route);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={generate}
        disabled={!enoughCards || loading}
        className="text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-lg px-4 py-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        title={!enoughCards ? 'Au moins 5 cartes requises' : undefined}
      >
        {loading ? 'Génération… (~15s)' : '✨ Générer un nouvel examen'}
      </button>
      {!enoughCards ? (
        <span className="text-xs text-amber-600">Au moins 5 cartes requises</span>
      ) : null}
      {error ? <span className="text-xs text-red-500">{error}</span> : null}
    </div>
  );
}
