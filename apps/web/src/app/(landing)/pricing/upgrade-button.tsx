'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function UpgradeButton({
  label = 'Passer à Pro',
  className,
}: {
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpgrade() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/stripe/checkout', { method: 'POST' });
      const data = await res.json();

      if (res.status === 401) {
        router.push('/signup?next=/pricing');
        return;
      }

      if (!res.ok || !data.url) {
        throw new Error(data.error ?? 'Impossible de lancer le paiement');
      }

      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleUpgrade}
        disabled={loading}
        className={
          className ??
          'mb-8 block w-full rounded-lg bg-indigo-600 py-3 text-center font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors'
        }
      >
        {loading ? 'Redirection…' : label}
      </button>
      {error ? (
        <p className="mt-2 text-sm text-red-600">{error}</p>
      ) : null}
    </>
  );
}
