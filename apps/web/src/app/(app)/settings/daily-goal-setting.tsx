'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { updateUser } from '@mnemo/shared/api';
import { DAILY_GOAL_OPTIONS } from '@mnemo/shared/constants';

const TIME_ESTIMATES: Record<number, string> = {
  10: '~5 min/jour',
  20: '~10 min/jour',
  30: '~15 min/jour',
  50: '~25 min/jour',
};

export function DailyGoalSetting({
  userId,
  initialGoal,
}: {
  userId: string;
  initialGoal: number;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [goal, setGoal] = useState(initialGoal);
  const [savedGoal, setSavedGoal] = useState(initialGoal);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const dirty = goal !== savedGoal;

  function handleSave() {
    setError(null);
    startTransition(async () => {
      try {
        await updateUser(supabase as never, userId, { daily_goal: goal });
        setSavedGoal(goal);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erreur');
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {DAILY_GOAL_OPTIONS.map((option) => (
          <button
            type="button"
            key={option}
            onClick={() => setGoal(option)}
            className={`rounded-xl border px-4 py-4 text-center transition-colors ${
              goal === option
                ? 'border-indigo-500 bg-indigo-50'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <div
              className={`text-2xl font-bold ${
                goal === option ? 'text-indigo-700' : 'text-gray-900'
              }`}
            >
              {option}
            </div>
            <div className="mt-1 text-xs text-gray-500">
              cartes · {TIME_ESTIMATES[option]}
            </div>
          </button>
        ))}
      </div>

      {error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : null}

      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-500">
          Actuel : {savedGoal} cartes/jour
        </p>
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
  );
}
