'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Route } from 'next';
import { createClient } from '@/lib/supabase/client';
import { createMockExamAttempt } from '@mnemo/shared/api';
import type { MockExam, MockExamQuestion } from '@mnemo/shared/types';

type ExamWithQuestions = MockExam & { questions: MockExamQuestion[] };

type AnswerDraft = {
  question_id: string;
  selected_letters: string[];
  started_at: number;
  finalized_time_spent?: number;
};

export function MockExamSession({
  exam,
  userId,
  facultyName,
}: {
  exam: ExamWithQuestions;
  userId: string;
  facultyName: string | null;
}) {
  const router = useRouter();
  const supabase = createClient();
  const total = exam.questions.length;
  const totalDurationMs = total * exam.time_per_question_seconds * 1000;
  const totalMinutes = Math.ceil(totalDurationMs / 60_000);

  // Phase briefing → confirmation AVANT de créer l'attempt et démarrer le timer
  const [phase, setPhase] = useState<'briefing' | 'playing'>('briefing');
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const [position, setPosition] = useState(0);
  const [answers, setAnswers] = useState<AnswerDraft[]>(() =>
    exam.questions.map((q) => ({
      question_id: q.id,
      selected_letters: [],
      started_at: Date.now(),
    })),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remainingMs, setRemainingMs] = useState(totalDurationMs);

  const startedAtRef = useRef<number>(Date.now());
  const submittedRef = useRef(false);

  const currentQ = exam.questions[position];
  const currentDraft = answers[position];

  const startExam = async () => {
    if (starting) return;
    setStarting(true);
    setStartError(null);
    try {
      const attempt = await createMockExamAttempt(supabase as never, exam.id, userId);
      setAttemptId(attempt.id);
      // Démarrer timers au clic, pas avant
      const now = Date.now();
      startedAtRef.current = now;
      setAnswers((prev) => prev.map((a, i) => (i === 0 ? { ...a, started_at: now } : a)));
      setPhase('playing');
    } catch (err) {
      setStartError(err instanceof Error ? err.message : 'Erreur démarrage');
      setStarting(false);
    }
  };

  // Timer global — actif seulement en phase 'playing'
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = setInterval(() => {
      const elapsed = Date.now() - startedAtRef.current;
      const remaining = Math.max(0, totalDurationMs - elapsed);
      setRemainingMs(remaining);
      if (remaining <= 0 && !submittedRef.current) {
        submittedRef.current = true;
        void submit();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [totalDurationMs, phase]);

  const toggleLetter = (letter: string) => {
    setAnswers((prev) =>
      prev.map((a, i) =>
        i === position
          ? {
              ...a,
              selected_letters: a.selected_letters.includes(letter)
                ? a.selected_letters.filter((l) => l !== letter)
                : [...a.selected_letters, letter].sort(),
            }
          : a,
      ),
    );
  };

  const goNext = () => {
    // Figer le temps passé sur la question courante
    setAnswers((prev) =>
      prev.map((a, i) =>
        i === position
          ? {
              ...a,
              finalized_time_spent:
                a.finalized_time_spent ??
                Math.round((Date.now() - a.started_at) / 1000),
            }
          : a,
      ),
    );
    if (position < total - 1) {
      setPosition((p) => p + 1);
      // Démarrer le timer de la prochaine question au prochain render
      setAnswers((prev) =>
        prev.map((a, i) =>
          i === position + 1 ? { ...a, started_at: Date.now() } : a,
        ),
      );
    }
  };

  const submit = async () => {
    if (submitting || !attemptId) return;
    setSubmitting(true);
    setError(null);

    // Finaliser le temps de la question en cours
    const finalized: AnswerDraft[] = answers.map((a, i) =>
      i === position && a.finalized_time_spent === undefined
        ? {
            ...a,
            finalized_time_spent: Math.round((Date.now() - a.started_at) / 1000),
          }
        : a,
    );

    try {
      const res = await fetch(`/api/mock-exams/${exam.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attempt_id: attemptId,
          answers: finalized.map((a) => ({
            question_id: a.question_id,
            selected_letters: a.selected_letters,
            time_spent_seconds: a.finalized_time_spent ?? 0,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Erreur soumission');
      router.replace(`/mock-exam/${exam.id}/result?attempt=${attemptId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur soumission');
      setSubmitting(false);
    }
  };

  const formatTime = (ms: number) => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const mm = Math.floor(totalSec / 60);
    const ss = totalSec % 60;
    return `${mm.toString().padStart(2, '0')}:${ss.toString().padStart(2, '0')}`;
  };

  const progressPct = useMemo(
    () => Math.round(((position + 1) / total) * 100),
    [position, total],
  );

  const timerColor =
    remainingMs < 60_000
      ? 'text-red-600'
      : remainingMs < 5 * 60_000
        ? 'text-orange-500'
        : 'text-gray-700';

  if (!currentQ || !currentDraft) {
    return null;
  }

  const isLast = position === total - 1;

  // ---------------------------------------------------------------------------
  // Phase briefing : confirmation avant démarrage du timer
  // ---------------------------------------------------------------------------
  if (phase === 'briefing') {
    const subjects = Array.from(
      new Set(exam.questions.map((q) => q.subject).filter((s): s is string => Boolean(s))),
    );

    return (
      <main className="max-w-2xl mx-auto p-8 min-h-screen flex flex-col justify-center">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-sm space-y-6">
          <div className="text-center">
            <p className="text-4xl mb-3">📝</p>
            <h1 className="text-2xl font-bold text-gray-900">{exam.title}</h1>
            {facultyName ? (
              <p className="text-sm text-gray-500 mt-1">{facultyName}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-indigo-50 rounded-xl p-3">
              <p className="text-xl font-bold text-indigo-600">{total}</p>
              <p className="text-xs text-indigo-700 uppercase tracking-wide">QCM</p>
            </div>
            <div className="bg-indigo-50 rounded-xl p-3">
              <p className="text-xl font-bold text-indigo-600">{totalMinutes}</p>
              <p className="text-xs text-indigo-700 uppercase tracking-wide">Minutes</p>
            </div>
            <div className="bg-indigo-50 rounded-xl p-3">
              <p className="text-xl font-bold text-indigo-600">5</p>
              <p className="text-xs text-indigo-700 uppercase tracking-wide">Items A-E</p>
            </div>
          </div>

          {subjects.length > 0 ? (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Matières couvertes
              </p>
              <div className="flex flex-wrap gap-2">
                {subjects.map((s) => (
                  <span
                    key={s}
                    className="text-xs bg-gray-100 text-gray-700 rounded-full px-2.5 py-1"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
            <p className="font-semibold mb-1">⚠️ Conditions d&apos;examen</p>
            <ul className="list-disc list-inside space-y-1 text-xs text-amber-800">
              <li>Le timer démarre dès que tu cliques sur « Commencer »</li>
              <li>Plusieurs réponses possibles par question (A, B, C, D, E)</li>
              <li>Pas de retour en arrière entre les questions</li>
              <li>Ne ferme pas l&apos;onglet — tu perdrais ta tentative</li>
            </ul>
          </div>

          {startError ? (
            <p className="text-sm text-red-600 text-center">{startError}</p>
          ) : null}

          <div className="flex gap-3">
            <Link
              href={(exam.deck_id ? `/deck/${exam.deck_id}/mock-exams` : '/mock-exams') as Route}
              className="flex-1 text-center text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:border-gray-400 rounded-xl py-3 transition-colors"
            >
              Annuler
            </Link>
            <button
              onClick={startExam}
              disabled={starting}
              className="flex-1 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl py-3 transition-colors disabled:opacity-50"
            >
              {starting ? 'Démarrage…' : 'Commencer l\'examen'}
            </button>
          </div>
        </div>
      </main>
    );
  }

  // ---------------------------------------------------------------------------
  // Phase playing : session active (timer + questions)
  // ---------------------------------------------------------------------------
  return (
    <main className="max-w-3xl mx-auto p-6 min-h-screen flex flex-col">
      {/* Header : progression + timer */}
      <div className="flex items-center justify-between mb-4 text-sm">
        <span className="text-gray-500">
          Question <span className="font-semibold text-gray-900">{position + 1}</span> / {total}
        </span>
        <span className={`font-mono font-semibold ${timerColor}`}>
          ⏱ {formatTime(remainingMs)}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-gray-100 rounded-full mb-8 overflow-hidden">
        <div
          className="h-full bg-indigo-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Stem */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-4">
        {currentQ.subject ? (
          <p className="text-xs font-semibold text-indigo-500 uppercase tracking-wider mb-2">
            {currentQ.subject}
          </p>
        ) : null}
        <p className="text-base font-medium text-gray-900 leading-relaxed">
          {currentQ.stem}
        </p>
      </div>

      {/* Choices */}
      <div className="space-y-2 mb-6 flex-1">
        {currentQ.choices.map((c) => {
          const selected = currentDraft.selected_letters.includes(c.letter);
          return (
            <button
              key={c.letter}
              onClick={() => toggleLetter(c.letter)}
              disabled={submitting}
              className={`w-full text-left flex items-start gap-3 p-4 rounded-xl border-2 transition-colors ${
                selected
                  ? 'border-indigo-500 bg-indigo-50'
                  : 'border-gray-200 bg-white hover:border-indigo-200'
              }`}
            >
              <span
                className={`shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center font-semibold text-sm ${
                  selected
                    ? 'border-indigo-500 bg-indigo-500 text-white'
                    : 'border-gray-300 text-gray-600'
                }`}
              >
                {c.letter}
              </span>
              <span className="text-sm text-gray-800 leading-relaxed">{c.text}</span>
            </button>
          );
        })}
      </div>

      {error ? (
        <p className="text-sm text-red-600 mb-3">{error}</p>
      ) : null}

      {/* Actions : pas de retour en arrière */}
      <div className="flex gap-3">
        {isLast ? (
          <button
            onClick={submit}
            disabled={submitting}
            className="flex-1 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl py-3 transition-colors disabled:opacity-50"
          >
            {submitting ? 'Soumission…' : 'Terminer l\'examen'}
          </button>
        ) : (
          <button
            onClick={goNext}
            disabled={submitting}
            className="flex-1 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl py-3 transition-colors disabled:opacity-50"
          >
            Question suivante →
          </button>
        )}
      </div>

      <p className="text-xs text-gray-400 text-center mt-3">
        Conditions d&apos;examen — pas de retour en arrière. Plusieurs réponses possibles par question.
      </p>
    </main>
  );
}
