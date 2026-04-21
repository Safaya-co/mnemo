'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Route } from 'next';
import { createClient } from '@/lib/supabase/client';
import { updateUser } from '@mnemo/shared/api';
import { DAILY_GOAL_OPTIONS, DAILY_GOAL_DEFAULT } from '@mnemo/shared/constants';
import { DEMO_DECKS, DEMO_SUBJECTS, createDemoDeck, type DemoSubject } from '@mnemo/shared/data';

const SUBJECTS = [
  'UE1 — Chimie / Biochimie',
  'UE2 — Biologie cellulaire',
  'UE3 — Physique / Biophysique',
  'UE4 — Biostatistiques',
  'UE5 — Anatomie',
  'UE6 — Pharmacologie',
  'UE7 — SSH',
  'Droit',
  'Langues',
  'Autre',
];

const EXAM_DATES: { label: string; value: string | null }[] = [
  { label: 'Juin 2026', value: '2026-06-15' },
  { label: 'Décembre 2026', value: '2026-12-15' },
  { label: 'Juin 2027', value: '2027-06-15' },
  { label: 'Plus tard', value: null },
];

export function OnboardingFlow({ userId }: { userId: string }) {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState(0);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [dailyGoal, setDailyGoal] = useState<number>(DAILY_GOAL_DEFAULT);
  const [examDate, setExamDate] = useState<string | null>(null);
  const [demoSubject, setDemoSubject] = useState<DemoSubject | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleSubject(subject: string) {
    setSelectedSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject],
    );
  }

  async function handleFinish() {
    setSaving(true);
    setError(null);

    try {
      await updateUser(supabase as never, userId, {
        daily_goal: dailyGoal,
        exam_date: examDate,
      });

      if (demoSubject) {
        await createDemoDeck(supabase as never, userId, demoSubject);
      }

      router.replace('/dashboard' as Route);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-[80vh] flex-col">
      {/* Progress dots */}
      <div className="mb-8 flex justify-center gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-2.5 w-2.5 rounded-full transition-colors ${
              i === step ? 'bg-indigo-600' : i < step ? 'bg-indigo-300' : 'bg-gray-200'
            }`}
          />
        ))}
      </div>

      <div className="flex-1">
        {step === 0 && (
          <div>
            <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              Qu&apos;est-ce que tu révises ?
            </h1>
            <p className="mb-6 text-sm text-gray-500">
              Choisis tes matières pour personnaliser ton expérience.
            </p>
            <div className="space-y-2">
              {SUBJECTS.map((subject) => {
                const selected = selectedSubjects.includes(subject);
                return (
                  <button
                    type="button"
                    key={subject}
                    onClick={() => toggleSubject(subject)}
                    className={`w-full rounded-xl border px-4 py-3.5 text-left text-base transition-colors ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50 font-semibold text-indigo-700'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    {subject}
                  </button>
                );
              })}
            </div>
            <div className="mt-6 space-y-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full rounded-xl bg-indigo-600 py-3.5 font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                Continuer
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full text-center text-sm text-gray-400 hover:text-gray-600"
              >
                Passer
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              Ton objectif du jour
            </h1>
            <p className="mb-8 text-sm text-gray-500">
              Combien de cartes veux-tu réviser chaque jour ?
            </p>
            <div className="space-y-3">
              {DAILY_GOAL_OPTIONS.map((goal) => (
                <button
                  type="button"
                  key={goal}
                  onClick={() => setDailyGoal(goal)}
                  className={`w-full rounded-xl border px-4 py-5 transition-colors ${
                    dailyGoal === goal
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div
                    className={`text-xl font-bold ${
                      dailyGoal === goal ? 'text-indigo-700' : 'text-gray-900'
                    }`}
                  >
                    {goal} cartes
                  </div>
                  <div className="mt-1 text-xs text-gray-500">
                    {goal <= 10
                      ? '~5 min/jour'
                      : goal <= 20
                        ? '~10 min/jour'
                        : goal <= 30
                          ? '~15 min/jour'
                          : '~25 min/jour'}
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-8 flex gap-3">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="flex-1 rounded-xl border border-gray-300 py-3.5 font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Retour
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex-1 rounded-xl bg-indigo-600 py-3.5 font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                Continuer
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              Date de ton examen
            </h1>
            <p className="mb-8 text-sm text-gray-500">
              On adaptera ton planning de révision en conséquence.
            </p>
            <div className="space-y-3">
              {EXAM_DATES.map((item) => (
                <button
                  type="button"
                  key={item.label}
                  onClick={() => setExamDate(item.value)}
                  className={`w-full rounded-xl border px-4 py-5 text-center text-lg font-semibold transition-colors ${
                    examDate === item.value
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-gray-200 bg-white text-gray-900 hover:border-gray-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="mt-8 flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex-1 rounded-xl border border-gray-300 py-3.5 font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Retour
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex-1 rounded-xl bg-indigo-600 py-3.5 font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                Continuer
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              Commence avec un deck démo
            </h1>
            <p className="mb-8 text-sm text-gray-500">
              Teste Mnemo avec 5 cartes prêtes à l&apos;emploi. Tu pourras créer tes propres decks
              juste après.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {DEMO_SUBJECTS.map((subject) => {
                const demo = DEMO_DECKS[subject];
                const selected = demoSubject === subject;
                return (
                  <button
                    type="button"
                    key={subject}
                    onClick={() => setDemoSubject(selected ? null : subject)}
                    className={`rounded-xl border px-4 py-5 text-left transition-colors ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="text-3xl">{demo.icon}</div>
                    <div
                      className={`mt-2 font-semibold ${
                        selected ? 'text-indigo-700' : 'text-gray-900'
                      }`}
                    >
                      {demo.subjectLabel}
                    </div>
                    <div className="mt-1 text-xs text-gray-500">{demo.description}</div>
                  </button>
                );
              })}
            </div>

            {error ? (
              <p className="mt-6 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                {error}
              </p>
            ) : null}

            <div className="mt-8 space-y-2">
              <button
                type="button"
                onClick={handleFinish}
                disabled={saving}
                className="w-full rounded-xl bg-indigo-600 py-3.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {saving
                  ? 'Enregistrement…'
                  : demoSubject
                    ? 'Créer le deck et commencer'
                    : 'Commencer sans deck démo'}
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={saving}
                className="w-full text-center text-sm text-gray-400 hover:text-gray-600 disabled:opacity-50"
              >
                Retour
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
