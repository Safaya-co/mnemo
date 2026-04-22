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
import { calculateXP, clozeToQuestionHtml, clozeToAnswer, isClozeText } from '@mnemo/shared/utils';
import { REVIEW_BUTTON_COLORS } from '@mnemo/shared/constants';
import type { Card, ReviewRating } from '@mnemo/shared/types';
import { ExplainPanel } from './explain-panel';

type Phase = 'front' | 'back' | 'done';

type Stats = {
  reviewed: number;
  correct: number;
  xp: number;
  againCount: number;
  hardCount: number;
  struggledCards: { id: string; front: string; rating: ReviewRating }[];
  nextReviewMs: number | null;
  totalResponseTimeMs: number;
  reflexStreak: number;
};

const REFLEX_THRESHOLD_MS = 1000;
const REFLEX_ALERT_COUNT = 5;
const EASY_ALERT_MIN_CARDS = 20;
const EASY_ALERT_THRESHOLD = 0.95;

export function ReviewSession({
  cards,
  deckId,
  userId,
  isCatchup,
  targetRetention,
}: {
  cards: Card[];
  deckId: string;
  userId: string;
  isCatchup: boolean;
  targetRetention?: number;
}) {
  const router = useRouter();
  const supabase = createClient();
  // progressIdx = position du curseur de notation (avance seulement)
  // viewIdx = carte actuellement affichée (peut reculer dans les cartes déjà notées)
  const [progressIdx, setProgressIdx] = useState(0);
  const [viewIdx, setViewIdx] = useState(0);
  const [ratingsHistory, setRatingsHistory] = useState<Record<string, ReviewRating>>({});
  const [phase, setPhase] = useState<Phase>('front');
  const [stats, setStats] = useState<Stats>({
    reviewed: 0,
    correct: 0,
    xp: 0,
    againCount: 0,
    hardCount: 0,
    struggledCards: [],
    nextReviewMs: null,
    totalResponseTimeMs: 0,
    reflexStreak: 0,
  });
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [startedAt] = useState(() => Date.now());
  const [flippedAt, setFlippedAt] = useState<number | null>(null);
  const [reflexAlert, setReflexAlert] = useState(false);
  const [easyAlert, setEasyAlert] = useState(false);
  const [wasSure, setWasSure] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [explainCardId, setExplainCardId] = useState<string | null>(null);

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

  const currentCard = cards[viewIdx];
  const isRevisiting = viewIdx < progressIdx;

  const flip = useCallback(() => {
    if (phase !== 'front' || isRevisiting) return;
    setPhase('back');
    setFlippedAt(Date.now());
    ensureSession();
  }, [phase, ensureSession, isRevisiting]);

  const goBack = useCallback(() => {
    if (viewIdx > 0) {
      setViewIdx((v) => v - 1);
      setPhase('back'); // cartes précédentes : toujours afficher front + back
    }
  }, [viewIdx]);

  const goForward = useCallback(() => {
    if (viewIdx < progressIdx) {
      setViewIdx((v) => v + 1);
      setPhase('back');
    }
  }, [viewIdx, progressIdx]);

  const resumeCurrent = useCallback(() => {
    setViewIdx(progressIdx);
    setPhase('front');
    setWasSure(false);
    setFlippedAt(null);
  }, [progressIdx]);

  const rate = useCallback(
    async (rating: ReviewRating) => {
      if (!currentCard || phase !== 'back' || animating || isRevisiting) return;
      setAnimating(true);
      setRatingsHistory((h) => ({ ...h, [currentCard.id]: rating }));

      const reviewedAt = new Date();
      const responseTimeMs = flippedAt !== null ? Date.now() - flippedAt : null;
      const newFsrsState = scheduleCard(currentCard, rating, reviewedAt, targetRetention);
      const isCorrect = rating !== 'again';
      const xp = calculateXP(currentCard, rating);

      // Hypercorrection boost : si l'user était sûr et s'est trompé
      const hypercorrection = wasSure && rating === 'again';
      const newPriorityBoost = hypercorrection
        ? (currentCard.priority_boost ?? 0) + 1
        : rating === 'good'
          ? 0 // reset si bien su
          : currentCard.priority_boost ?? 0;

      // Fire-and-forget API calls
      updateCard(supabase as never, currentCard.id, {
        fsrs_state: newFsrsState,
        priority_boost: newPriorityBoost,
      }).catch(
        (e) => console.error('Failed to update card:', e?.message ?? JSON.stringify(e)),
      );

      // Hypercorrection : auto-ouvrir le tuteur pour l'explication renforcée
      if (hypercorrection) {
        setExplainCardId(currentCard.id);
      }
      createReview(supabase as never, {
        card_id: currentCard.id,
        user_id: userId,
        rating,
        scheduled_at: currentCard.fsrs_state
          ? getNextReviewDate(currentCard.fsrs_state).toISOString()
          : reviewedAt.toISOString(),
        reviewed_at: reviewedAt.toISOString(),
        fsrs_state: newFsrsState,
        ...(responseTimeMs !== null ? { response_time_ms: responseTimeMs } : {}),
      } as never).catch((e) => console.error('Failed to create review:', e?.message ?? JSON.stringify(e)));

      const nextReviewMs = getNextReviewDate(newFsrsState).getTime();
      const newStruggled = [...stats.struggledCards];
      if (rating !== 'good') {
        newStruggled.push({
          id: currentCard.id,
          front: currentCard.front,
          rating,
        });
      }

      const isReflex = responseTimeMs !== null && responseTimeMs < REFLEX_THRESHOLD_MS;
      const newReflexStreak = isReflex ? stats.reflexStreak + 1 : 0;

      const newStats: Stats = {
        reviewed: stats.reviewed + 1,
        correct: stats.correct + (isCorrect ? 1 : 0),
        xp: stats.xp + xp,
        againCount: stats.againCount + (rating === 'again' ? 1 : 0),
        hardCount: stats.hardCount + (rating === 'hard' ? 1 : 0),
        struggledCards: newStruggled,
        nextReviewMs:
          stats.nextReviewMs === null
            ? nextReviewMs
            : Math.min(stats.nextReviewMs, nextReviewMs),
        totalResponseTimeMs:
          stats.totalResponseTimeMs + (responseTimeMs ?? 0),
        reflexStreak: newReflexStreak,
      };
      setStats(newStats);

      if (newReflexStreak >= REFLEX_ALERT_COUNT && !reflexAlert) {
        setReflexAlert(true);
      }

      // Alerte « trop facile » si > 95% de Su sur 20+ cartes
      const goodRatio =
        (newStats.reviewed - newStats.againCount - newStats.hardCount) /
        newStats.reviewed;
      if (
        newStats.reviewed >= EASY_ALERT_MIN_CARDS &&
        goodRatio > EASY_ALERT_THRESHOLD &&
        !easyAlert
      ) {
        setEasyAlert(true);
      }

      const isLast = progressIdx >= cards.length - 1;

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
        setProgressIdx((i) => i + 1);
        setViewIdx((i) => i + 1);
        setPhase('front');
        setWasSure(false);
        setFlippedAt(null);
        setAnimating(false);
      }, 200);
    },
    [currentCard, phase, animating, stats, progressIdx, cards.length, supabase, userId, ensureSession, flippedAt, reflexAlert, easyAlert, targetRetention, wasSure, isRevisiting],
  );

  if (phase === 'done') {
    const percent =
      stats.reviewed > 0 ? Math.round((stats.correct / stats.reviewed) * 100) : 0;
    const durationSec = Math.round((Date.now() - startedAt) / 1000);
    const durationLabel =
      durationSec < 60 ? `${durationSec}s` : `${Math.round(durationSec / 60)} min`;
    const message =
      percent >= 80
        ? 'Excellent travail, continue comme ça !'
        : percent >= 50
          ? 'Bien joué — la régularité fait tout.'
          : 'Chaque révision compte. À bientôt !';

    const goodCount = stats.reviewed - stats.againCount - stats.hardCount;
    const nextReviewLabel = stats.nextReviewMs
      ? formatRelativeTime(stats.nextReviewMs)
      : null;
    const avgResponseSec =
      stats.reviewed > 0
        ? (stats.totalResponseTimeMs / stats.reviewed / 1000).toFixed(1)
        : '0';

    return (
      <main className="flex min-h-screen items-center justify-center bg-indigo-50 p-4">
        <div className="bg-white rounded-2xl shadow-sm p-6 sm:p-8 max-w-lg w-full">
          <div className="text-center">
            <p className="text-5xl mb-4">🎉</p>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Session terminée !</h1>
            <p className="text-gray-500 mb-6">{message}</p>
          </div>

          {/* Stats principales */}
          <div className="grid grid-cols-2 gap-2 mb-3 sm:grid-cols-4">
            <StatBlock label="Cartes" value={stats.reviewed.toString()} />
            <StatBlock label="Correctes" value={`${percent}%`} />
            <StatBlock label="XP" value={`+${stats.xp}`} />
            <StatBlock label="Durée" value={durationLabel} />
          </div>
          <p className="mb-6 text-center text-xs text-gray-500">
            Temps moyen de réponse : {avgResponseSec}s
          </p>

          {/* Breakdown par rating */}
          <div className="mb-6">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
              Répartition
            </p>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-gray-100">
              {stats.againCount > 0 ? (
                <div
                  className="bg-red-400 transition-all"
                  style={{ width: `${(stats.againCount / stats.reviewed) * 100}%` }}
                  title={`${stats.againCount} Pas su`}
                />
              ) : null}
              {stats.hardCount > 0 ? (
                <div
                  className="bg-orange-400 transition-all"
                  style={{ width: `${(stats.hardCount / stats.reviewed) * 100}%` }}
                  title={`${stats.hardCount} Hésité`}
                />
              ) : null}
              {goodCount > 0 ? (
                <div
                  className="bg-emerald-500 transition-all"
                  style={{ width: `${(goodCount / stats.reviewed) * 100}%` }}
                  title={`${goodCount} Su`}
                />
              ) : null}
            </div>
            <div className="mt-2 flex items-center gap-4 text-xs text-gray-600">
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full bg-red-400" />
                Pas su ({stats.againCount})
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full bg-orange-400" />
                Hésité ({stats.hardCount})
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                Su ({goodCount})
              </span>
            </div>
          </div>

          {/* Cartes à revoir */}
          {stats.struggledCards.length > 0 ? (
            <div className="mb-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                À retravailler ({stats.struggledCards.length})
              </p>
              <ul className="space-y-1.5 rounded-lg border border-gray-100 bg-gray-50 p-3">
                {stats.struggledCards.slice(0, 3).map((card) => (
                  <li
                    key={card.id}
                    className="flex items-start gap-2 text-sm text-gray-700"
                  >
                    <span
                      className={
                        card.rating === 'again' ? 'text-red-500' : 'text-orange-500'
                      }
                    >
                      {card.rating === 'again' ? '✕' : '~'}
                    </span>
                    <span className="flex-1 truncate">{card.front}</span>
                  </li>
                ))}
                {stats.struggledCards.length > 3 ? (
                  <li className="pl-5 text-xs text-gray-400">
                    et {stats.struggledCards.length - 3} autres…
                  </li>
                ) : null}
              </ul>
            </div>
          ) : null}

          {/* Prochaine session */}
          {nextReviewLabel ? (
            <div className="mb-6 rounded-lg border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
              <span className="font-semibold">Prochaine session :</span> {nextReviewLabel}
            </div>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              onClick={() => router.push(`/deck/${deckId}`)}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold transition-colors"
            >
              Retour au deck
            </button>
            <button
              onClick={() => router.push('/dashboard')}
              className="flex-1 border border-gray-300 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
            >
              Dashboard
            </button>
          </div>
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
            style={{ width: `${(progressIdx / cards.length) * 100}%` }}
          />
        </div>
        <span className="text-gray-500 text-sm whitespace-nowrap">
          {isRevisiting ? `${viewIdx + 1}/${cards.length} (revue)` : `${progressIdx + 1}/${cards.length}`}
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

      {/* Alerte « trop facile » — suggérer d'ajouter des cartes plus difficiles */}
      {easyAlert ? (
        <div className="mx-6 mb-4 flex items-start gap-3 rounded-xl border border-purple-200 bg-purple-50 px-4 py-3">
          <span className="text-lg">🎯</span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-purple-900">
              Ces cartes semblent trop faciles pour toi
            </p>
            <p className="mt-0.5 text-xs text-purple-800">
              {Math.round(((stats.reviewed - stats.againCount - stats.hardCount) / stats.reviewed) * 100)}%
              de réussite — tu peux augmenter la difficulté en ajoutant des cartes plus
              complexes, ou monter la rétention cible dans tes paramètres.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEasyAlert(false)}
            className="text-purple-400 hover:text-purple-600"
            aria-label="Ignorer"
          >
            ✕
          </button>
        </div>
      ) : null}

      {/* Alerte fatigue cognitive / réponses réflexes */}
      {reflexAlert ? (
        <div className="mx-6 mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <span className="text-lg">🌙</span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-900">
              Tu réponds vite — tout va bien ?
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              Si tu cliques avant de vraiment réfléchir, la révision perd en efficacité.
              Pause de 5 min ou reprends demain ?
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReflexAlert(false)}
            className="text-amber-400 hover:text-amber-600"
            aria-label="Ignorer"
          >
            ✕
          </button>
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
              {isClozeText(currentCard.front) ? (
                <p
                  className="text-xl font-medium text-gray-900 leading-8"
                  dangerouslySetInnerHTML={{ __html: clozeToQuestionHtml(currentCard.front) }}
                />
              ) : (
                <p className="text-xl font-medium text-gray-900 leading-8">
                  {currentCard.front}
                </p>
              )}
              <p className="text-sm text-gray-400 mt-8">
                Clique pour voir la réponse
              </p>
            </button>
          ) : (
            <div className="p-10 min-h-[320px]">
              <p className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-3">
                Recto
              </p>
              {isClozeText(currentCard.front) ? (
                <p
                  className="text-base text-gray-500 mb-5"
                  dangerouslySetInnerHTML={{ __html: clozeToQuestionHtml(currentCard.front) }}
                />
              ) : (
                <p className="text-base text-gray-500 mb-5">
                  {currentCard.front}
                </p>
              )}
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

              {currentCard.source_text ? (
                <details className="mt-6 rounded-lg border border-gray-100 bg-gray-50">
                  <summary className="cursor-pointer px-4 py-2 text-xs font-semibold text-gray-500 hover:text-gray-700">
                    📖 Extrait du cours d&apos;origine
                  </summary>
                  <p className="px-4 pb-3 text-sm italic text-gray-600">
                    « {currentCard.source_text} »
                  </p>
                </details>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Mode revisit : consultation d'une carte déjà notée */}
      {isRevisiting ? (
        <>
          <div className="flex items-center justify-center gap-2 pb-2">
            <span className="text-xs text-gray-500">Ta réponse :</span>
            <span
              className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full text-white"
              style={{
                backgroundColor:
                  REVIEW_BUTTON_COLORS[ratingsHistory[currentCard.id] ?? 'good'],
              }}
            >
              {ratingsHistory[currentCard.id] === 'again'
                ? 'Pas su'
                : ratingsHistory[currentCard.id] === 'hard'
                  ? 'Hésité'
                  : 'Su ✓'}
            </span>
            <span className="text-[11px] text-gray-400">
              (FSRS déjà mis à jour — lecture seule)
            </span>
          </div>

          <div className="flex gap-3 px-6 pb-8 max-w-2xl mx-auto w-full">
            <button
              onClick={goBack}
              disabled={viewIdx === 0}
              className="flex-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:border-indigo-400 rounded-xl py-3 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ← Précédente
            </button>
            <button
              onClick={goForward}
              className="flex-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:border-indigo-400 rounded-xl py-3 transition-colors"
            >
              Suivante →
            </button>
            <button
              onClick={resumeCurrent}
              className="flex-1 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl py-3 transition-colors"
            >
              Reprendre ({progressIdx + 1}/{cards.length})
            </button>
          </div>
        </>
      ) : (
        <>
          {/* Actions secondaires : J'étais sûr + Pourquoi ? */}
          {phase === 'back' ? (
            <div className="flex items-center justify-center gap-5 pb-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-500 hover:text-gray-800 transition-colors">
                <input
                  type="checkbox"
                  checked={wasSure}
                  onChange={(e) => setWasSure(e.target.checked)}
                  className="h-3.5 w-3.5 accent-indigo-600"
                  disabled={animating}
                />
                <span>J&apos;étais sûr de ma réponse</span>
              </label>
              <span className="text-gray-300">·</span>
              <button
                type="button"
                onClick={() => setExplainCardId(currentCard.id)}
                disabled={animating}
                className="text-xs text-gray-400 hover:text-indigo-600 transition-colors disabled:opacity-40"
              >
                💡 Pourquoi ?
              </button>
              {progressIdx > 0 ? (
                <>
                  <span className="text-gray-300">·</span>
                  <button
                    type="button"
                    onClick={goBack}
                    disabled={animating}
                    className="text-xs text-gray-400 hover:text-indigo-600 transition-colors disabled:opacity-40"
                  >
                    ← Revoir précédente
                  </button>
                </>
              ) : null}
            </div>
          ) : null}
          {wasSure && phase === 'back' ? (
            <p className="mb-2 text-center text-[11px] text-indigo-600">
              Si tu cliques « Pas su », le tuteur t&apos;expliquera et cette carte reviendra plus tôt.
            </p>
          ) : null}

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
          ) : phase === 'front' && progressIdx > 0 ? (
            <div className="flex justify-center pb-8">
              <button
                type="button"
                onClick={goBack}
                className="text-xs text-gray-400 hover:text-indigo-600 transition-colors"
              >
                ← Revoir la carte précédente
              </button>
            </div>
          ) : null}
        </>
      )}

      {explainCardId ? (
        <ExplainPanel
          cardId={explainCardId}
          onClose={() => setExplainCardId(null)}
        />
      ) : null}
    </main>
  );
}

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-indigo-50 p-3 text-center">
      <p className="text-xl font-bold text-indigo-600 sm:text-2xl">{value}</p>
      <p className="mt-0.5 text-[10px] uppercase tracking-wide text-indigo-700 sm:text-xs">
        {label}
      </p>
    </div>
  );
}

function formatRelativeTime(ms: number): string {
  const now = Date.now();
  const diff = ms - now;

  if (diff < 0) return 'dès maintenant';

  const minutes = Math.round(diff / 60000);
  if (minutes < 60) return `dans ${minutes} min`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `dans ${hours} h`;

  const days = Math.round(hours / 24);
  if (days === 1) return 'demain';
  if (days < 7) return `dans ${days} jours`;
  if (days < 30) return `dans ${Math.round(days / 7)} semaine${days >= 14 ? 's' : ''}`;

  const months = Math.round(days / 30);
  return `dans ${months} mois`;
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
