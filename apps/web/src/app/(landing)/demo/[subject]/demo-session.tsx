'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Route } from 'next';
import type { DemoDeck } from '@mnemo/shared/data';
import { REVIEW_BUTTON_COLORS } from '@mnemo/shared/constants';

type Phase = 'front' | 'back' | 'done';
type Rating = 'again' | 'hard' | 'good';

export function DemoSession({ demo }: { demo: DemoDeck }) {
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>('front');
  const [stats, setStats] = useState({ reviewed: 0, correct: 0 });

  const cards = demo.cards;
  const total = cards.length;
  const currentCard = cards[idx];

  function flip() {
    setPhase('back');
  }

  function rate(r: Rating) {
    const isCorrect = r === 'good';
    const newStats = {
      reviewed: stats.reviewed + 1,
      correct: stats.correct + (isCorrect ? 1 : 0),
    };

    if (idx + 1 >= total) {
      setStats(newStats);
      setPhase('done');
      return;
    }

    setStats(newStats);
    setIdx(idx + 1);
    setPhase('front');
  }

  if (phase === 'done') {
    const accuracy = stats.reviewed > 0 ? Math.round((stats.correct / stats.reviewed) * 100) : 0;

    return (
      <main className="mx-auto max-w-2xl px-6 py-12 sm:py-16">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-5xl">🎉</div>
          <h1 className="mb-2 text-2xl font-bold sm:text-3xl">Bravo !</h1>
          <p className="mb-8 text-gray-600">
            Tu as terminé ta première session Mnemo. Imagine ce que tu peux faire avec
            tes propres cours.
          </p>

          <div className="mb-8 grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-indigo-50 p-4">
              <div className="text-3xl font-bold text-indigo-600">{stats.reviewed}</div>
              <div className="text-xs text-indigo-700">cartes révisées</div>
            </div>
            <div className="rounded-xl bg-green-50 p-4">
              <div className="text-3xl font-bold text-green-600">{accuracy}%</div>
              <div className="text-xs text-green-700">de réussite</div>
            </div>
          </div>

          <div className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50/50 p-5 text-left">
            <h2 className="mb-2 font-semibold text-indigo-900">
              Et après ? Avec un compte Mnemo tu peux :
            </h2>
            <ul className="space-y-1 text-sm text-indigo-800">
              <li>• Importer tes propres cours (texte, PDF)</li>
              <li>• Générer des flashcards avec l&apos;IA</li>
              <li>• Suivre ta progression réelle par matière</li>
              <li>• Réviser au bon moment grâce à FSRS v6</li>
            </ul>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href={'/signup' as Route}
              className="flex-1 rounded-lg bg-indigo-600 py-3 text-center font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Créer mon compte gratuit
            </Link>
            <Link
              href="/demo"
              className="flex-1 rounded-lg border border-gray-300 py-3 text-center font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Essayer une autre matière
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!currentCard) return null;

  return (
    <main className="mx-auto flex max-w-2xl flex-col px-6 pb-8">
      {/* Progress */}
      <div className="py-4 text-center text-sm text-gray-500">
        {demo.icon} {demo.subjectLabel} · Carte {idx + 1}/{total}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
        <div
          className="h-full bg-indigo-600 transition-all duration-300"
          style={{ width: `${((idx + (phase === 'back' ? 1 : 0)) / total) * 100}%` }}
        />
      </div>

      {/* Card */}
      <div
        onClick={phase === 'front' ? flip : undefined}
        className={`my-8 flex-1 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm min-h-[280px] flex flex-col justify-center ${
          phase === 'front' ? 'cursor-pointer hover:border-indigo-300' : ''
        }`}
      >
        <div className="text-center text-xs font-semibold uppercase tracking-wide text-gray-400">
          {phase === 'front' ? 'Question' : 'Réponse'}
        </div>
        <div className="mt-4 text-center text-xl text-gray-900 sm:text-2xl">
          {phase === 'front' ? currentCard.front : currentCard.back}
        </div>
        {phase === 'front' ? (
          <p className="mt-8 text-center text-xs text-gray-400">
            Clique sur la carte pour voir la réponse
          </p>
        ) : null}
      </div>

      {/* Rating buttons */}
      {phase === 'back' ? (
        <div className="flex gap-3">
          <RatingButton
            label="Pas su"
            color={REVIEW_BUTTON_COLORS.again}
            onClick={() => rate('again')}
          />
          <RatingButton
            label="Hésité"
            color={REVIEW_BUTTON_COLORS.hard}
            onClick={() => rate('hard')}
          />
          <RatingButton
            label="Su ✓"
            color={REVIEW_BUTTON_COLORS.good}
            onClick={() => rate('good')}
          />
        </div>
      ) : null}
    </main>
  );
}

function RatingButton({
  label,
  color,
  onClick,
}: {
  label: string;
  color: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex-1 rounded-xl py-4 font-bold text-white text-[15px] transition-opacity hover:opacity-90"
      style={{ backgroundColor: color }}
    >
      {label}
    </button>
  );
}
