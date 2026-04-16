'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  updateCard,
  createReview,
  createSession,
  endSession,
  getReviewHistory,
  updateUser,
} from '@mnemo/shared/api';
import { calculateStreak } from '@mnemo/shared/utils';
import { scheduleCard, getNextReviewDate } from '@mnemo/shared/fsrs';
import { calculateXP, clozeToQuestion, clozeToAnswer, isClozeText } from '@mnemo/shared/utils';
import { REVIEW_BUTTON_COLORS } from '@mnemo/shared/constants';
import type { Card, ReviewRating } from '@mnemo/shared/types';

type Phase = 'front' | 'back' | 'done';

type Stats = { reviewed: number; correct: number; xp: number };

export function ReviewSession({
  cards,
  deckId,
  userId,
  isCatchup,
}: {
  cards: Card[];
  deckId: string;
  userId: string;
  isCatchup: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>('front');
  const [stats, setStats] = useState<Stats>({ reviewed: 0, correct: 0, xp: 0 });
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [animating, setAnimating] = useState(false);

  // Create session on first card
  const ensureSession = useCallback(async () => {
    if (sessionId) return sessionId;
    try {
      const s = await createSession(supabase as never, {
        user_id: userId,
        started_at: new Date().toISOString(),
        ended_at: null,
        cards_reviewed: 0,
        cards_correct: 0,
      });
      setSessionId(s.id);
      return s.id;
    } catch (e) {
      console.error('Failed to create session:', e);
      return null;
    }
  }, [sessionId, supabase, userId]);

  const currentCard = cards[idx];

  const flip = useCallback(() => {
    if (phase !== 'front') return;
    setPhase('back');
    ensureSession();
  }, [phase, ensureSession]);

  const rate = useCallback(
    async (rating: ReviewRating) => {
      if (!currentCard || phase !== 'back' || animating) return;
      setAnimating(true);

      const reviewedAt = new Date();
      const newFsrsState = scheduleCard(currentCard, rating, reviewedAt);
      const isCorrect = rating !== 'again';
      const xp = calculateXP(currentCard, rating);

      // Fire-and-forget API calls
      updateCard(supabase as never, currentCard.id, { fsrs_state: newFsrsState }).catch(
        (e) => console.error('Failed to update card:', e?.message ?? JSON.stringify(e)),
      );
      createReview(supabase as never, {
        card_id: currentCard.id,
        user_id: userId,
        rating,
        scheduled_at: currentCard.fsrs_state
          ? getNextReviewDate(currentCard.fsrs_state).toISOString()
          : reviewedAt.toISOString(),
        reviewed_at: reviewedAt.toISOString(),
        fsrs_state: newFsrsState,
      }).catch((e) => console.error('Failed to create review:', e?.message ?? JSON.stringify(e)));

      const newStats: Stats = {
        reviewed: stats.reviewed + 1,
        correct: stats.correct + (isCorrect ? 1 : 0),
        xp: stats.xp + xp,
      };
      setStats(newStats);

      const isLast = idx >= cards.length - 1;

      if (isLast) {
        const sid = await ensureSession();
        if (sid) {
          endSession(supabase as never, sid, newStats.reviewed, newStats.correct).catch(
            (e) => console.error('Failed to end session:', e?.message ?? JSON.stringify(e)),
          );
        }
        // Update streak
        getReviewHistory(supabase as never, userId, 500)
          .then((revs) => {
            const streak = calculateStreak(revs.map((r) => new Date(r.reviewed_at)));
            return updateUser(supabase as never, userId, { streak_count: streak });
          })
          .catch((e) => console.error('Failed to update streak:', e));
        setPhase('done');
        setAnimating(false);
        return;
      }

      // Animate card out then in
      setTimeout(() => {
        setIdx((i) => i + 1);
        setPhase('front');
        setAnimating(false);
      }, 200);
    },
    [currentCard, phase, animating, stats, idx, cards.length, supabase, userId, ensureSession],
  );

  if (phase === 'done') {
    const percent =
      stats.reviewed > 0 ? Math.round((stats.correct / stats.reviewed) * 100) : 0;
    const message =
      percent >= 80
        ? 'Excellent travail, continue comme ça !'
        : percent >= 50
          ? 'Bien joué — la régularité fait tout.'
          : 'Chaque révision compte. À bientôt !';

    return (
      <main className="flex min-h-screen items-center justify-center bg-indigo-50 p-4">
        <div className="bg-white rounded-2xl shadow-sm p-8 max-w-md w-full text-center">
          <p className="text-5xl mb-4">🎉</p>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Session terminée !</h1>
          <p className="text-gray-500 mb-8">{message}</p>

          <div className="flex justify-center gap-8 mb-8">
            <div className="text-center">
              <p className="text-2xl font-bold text-indigo-600">{stats.reviewed}</p>
              <p className="text-xs text-gray-500 mt-1">Cartes</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-indigo-600">{percent}%</p>
              <p className="text-xs text-gray-500 mt-1">Correctes</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-indigo-600">+{stats.xp}</p>
              <p className="text-xs text-gray-500 mt-1">XP</p>
            </div>
          </div>

          <button
            onClick={() => router.push(`/deck/${deckId}`)}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold transition-colors"
          >
            Retour au deck
          </button>
        </div>
      </main>
    );
  }

  if (!currentCard) return null;

  return (
    <main className="flex flex-col min-h-screen bg-indigo-50">
      {/* Header: progress */}
      <div className="flex items-center gap-3 px-6 pt-6 pb-4">
        <button
          onClick={() => router.back()}
          className="text-indigo-600 hover:text-indigo-800 text-lg"
        >
          ✕
        </button>
        <div className="flex-1 bg-gray-200 rounded-full h-2">
          <div
            className="bg-indigo-500 rounded-full h-2 transition-all duration-300"
            style={{ width: `${(idx / cards.length) * 100}%` }}
          />
        </div>
        <span className="text-gray-500 text-sm whitespace-nowrap">
          {idx + 1}/{cards.length}
        </span>
      </div>

      {/* Catch-up notice */}
      {isCatchup ? (
        <div className="mx-6 mb-4 bg-blue-50 border border-blue-200 rounded-xl px-4 py-2 text-center">
          <p className="text-blue-600 text-sm">
            Sélection des cartes les plus importantes — bonne session !
          </p>
        </div>
      ) : null}

      {/* Card */}
      <div className="flex-1 flex items-center justify-center px-6 pb-4">
        <div
          className={`bg-white rounded-2xl shadow-sm w-full max-w-2xl transition-opacity duration-200 ${animating ? 'opacity-0' : 'opacity-100'}`}
        >
          {phase === 'front' ? (
            <button
              onClick={flip}
              className="w-full p-10 text-center cursor-pointer hover:bg-gray-50 rounded-2xl transition-colors min-h-[320px] flex flex-col items-center justify-center"
            >
              <p className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-6">
                Recto
              </p>
              <p className="text-xl font-medium text-gray-900 leading-8">
                {isClozeText(currentCard.front) ? clozeToQuestion(currentCard.front) : currentCard.front}
              </p>
              <p className="text-sm text-gray-400 mt-8">
                Clique pour voir la réponse
              </p>
            </button>
          ) : (
            <div className="p-10 min-h-[320px]">
              <p className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-3">
                Recto
              </p>
              <p className="text-base text-gray-500 mb-5">
                {isClozeText(currentCard.front) ? clozeToQuestion(currentCard.front) : currentCard.front}
              </p>
              <hr className="border-gray-100 mb-5" />
              <p className="text-xs font-semibold text-emerald-500 uppercase tracking-widest mb-3">
                Verso
              </p>
              {isClozeText(currentCard.front) ? (
                <p
                  className="text-xl font-medium text-gray-900 leading-8"
                  dangerouslySetInnerHTML={{
                    __html: clozeToAnswer(currentCard.front)
                      .replace(/\*\*(.+?)\*\*/g, '<span class="text-emerald-600 font-bold underline decoration-2 decoration-emerald-300">$1</span>'),
                  }}
                />
              ) : (
                <p className="text-xl font-medium text-gray-900 leading-8">
                  {currentCard.back}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Rating buttons */}
      {phase === 'back' ? (
        <div className="flex gap-3 px-6 pb-8 max-w-2xl mx-auto w-full">
          <RatingButton
            label="Pas su"
            color={REVIEW_BUTTON_COLORS.again}
            onClick={() => rate('again')}
            disabled={animating}
          />
          <RatingButton
            label="Hésité"
            color={REVIEW_BUTTON_COLORS.hard}
            onClick={() => rate('hard')}
            disabled={animating}
          />
          <RatingButton
            label="Su ✓"
            color={REVIEW_BUTTON_COLORS.good}
            onClick={() => rate('good')}
            disabled={animating}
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
  disabled,
}: {
  label: string;
  color: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex-1 py-4 rounded-xl font-bold text-white text-[15px] transition-opacity hover:opacity-90 disabled:opacity-50"
      style={{ backgroundColor: color }}
    >
      {label}
    </button>
  );
}
