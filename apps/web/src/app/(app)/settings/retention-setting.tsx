'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Route } from 'next';
import { createClient } from '@/lib/supabase/client';
import { updateUser } from '@mnemo/shared/api';

const MIN_RETENTION = 0.8;
const MAX_RETENTION = 0.95;
const DEFAULT_RETENTION = 0.9;

export function RetentionSetting({
  userId,
  initialRetention,
  initialFsrsParams,
  isPro,
}: {
  userId: string;
  initialRetention: number;
  initialFsrsParams: Record<string, unknown> | null;
  isPro: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [retention, setRetention] = useState(initialRetention);
  const [savedRetention, setSavedRetention] = useState(initialRetention);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const dirty = Math.abs(retention - savedRetention) > 0.001;
  const retentionPercent = Math.round(retention * 100);

  function getLabel() {
    if (retentionPercent <= 82) return 'Sprint intensif (moins de révisions, plus d\'oublis)';
    if (retentionPercent <= 88) return 'Efficace (recommandé pour révisions quotidiennes)';
    if (retentionPercent <= 92) return 'Équilibre standard (défaut)';
    return 'Sécurité maximale (examens imminents)';
  }

  function handleSave() {
    setError(null);
    const newParams = {
      ...(initialFsrsParams ?? {}),
      target_retention: retention,
    };

    startTransition(async () => {
      try {
        await updateUser(supabase as never, userId, { fsrs_params: newParams });
        setSavedRetention(retention);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erreur');
      }
    });
  }

  if (!isPro) {
    return (
      <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-purple-50 p-5">
        <div className="flex items-start gap-3">
          <span className="text-2xl">✨</span>
          <div className="flex-1">
            <p className="font-semibold text-indigo-900">
              Feature Pro
            </p>
            <p className="mt-1 text-sm text-indigo-800">
              La rétention cible ajustable permet d&apos;adapter FSRS à ton rythme :
              85% pour des sprints intensifs, 95% avant un examen. Disponible avec
              l&apos;abonnement Pro.
            </p>
            <Link
              href={'/pricing' as Route}
              className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Découvrir Pro
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="text-sm text-gray-600">Rétention cible</span>
          <span className="text-2xl font-bold text-indigo-600">{retentionPercent}%</span>
        </div>

        <input
          type="range"
          min={MIN_RETENTION * 100}
          max={MAX_RETENTION * 100}
          step={1}
          value={retentionPercent}
          onChange={(e) => setRetention(parseInt(e.target.value, 10) / 100)}
          className="w-full accent-indigo-600"
        />

        <div className="mt-1 flex justify-between text-xs text-gray-400">
          <span>{MIN_RETENTION * 100}%</span>
          <span>{MAX_RETENTION * 100}%</span>
        </div>

        <p className="mt-3 text-sm text-gray-600">{getLabel()}</p>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-500">
          Actuel : {Math.round(savedRetention * 100)}%
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setRetention(DEFAULT_RETENTION)}
            className="text-xs text-gray-500 hover:text-gray-700"
          >
            Valeur par défaut
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || isPending}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {isPending ? 'Enregistrement…' : dirty ? 'Enregistrer' : 'Enregistré'}
          </button>
        </div>
      </div>
    </div>
  );
}
