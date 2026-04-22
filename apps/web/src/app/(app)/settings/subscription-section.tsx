'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Route } from 'next';

export function SubscriptionSection({ isPro }: { isPro: boolean }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openPortal = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error ?? 'Impossible d\'ouvrir le portail');
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
      setLoading(false);
    }
  };

  if (isPro) {
    return (
      <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl p-4">
        <div>
          <p className="text-sm font-medium text-indigo-900">✨ Compte Pro actif</p>
          <p className="text-xs text-indigo-700 mt-1">
            Générations IA illimitées, tuteur « Pourquoi ? », rétention cible personnalisée.
          </p>
        </div>
        <button
          onClick={openPortal}
          disabled={loading}
          className="shrink-0 text-sm font-medium text-indigo-700 hover:text-indigo-900 border border-indigo-300 hover:border-indigo-500 bg-white rounded-lg px-4 py-2 transition-colors disabled:opacity-50"
        >
          {loading ? 'Chargement…' : 'Gérer mon abonnement'}
        </button>
        {error ? (
          <p className="text-xs text-red-600 mt-1 w-full">{error}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-4 bg-gray-50 border border-gray-200 rounded-xl p-4">
      <div>
        <p className="text-sm font-medium text-gray-900">Compte Gratuit</p>
        <p className="text-xs text-gray-600 mt-1">
          60 cartes IA/mois. Passe à Pro pour des générations illimitées et plus.
        </p>
      </div>
      <Link
        href={'/pricing' as Route}
        className="shrink-0 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg px-4 py-2 transition-colors"
      >
        Passer à Pro
      </Link>
    </div>
  );
}
