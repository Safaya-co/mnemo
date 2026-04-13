import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Grade } from 'ts-fsrs';
import type { Card, ReviewRating } from '../types/index.js';
import type { FSRSState } from '../types/fsrs-state.js';
import { FSRS_DEFAULTS } from '../constants/index.js';

const params = generatorParameters({ request_retention: FSRS_DEFAULTS.TARGET_RETENTION });
const f = fsrs(params);

// Mapping string → State enum (ts-fsrs)
const STATE_MAP: Record<FSRSState['state'], State> = {
  New: State.New,
  Learning: State.Learning,
  Review: State.Review,
  Relearning: State.Relearning,
};

// Mapping State enum → string (notre type)
const STATE_REVERSE_MAP: Record<State, FSRSState['state']> = {
  [State.New]: 'New',
  [State.Learning]: 'Learning',
  [State.Review]: 'Review',
  [State.Relearning]: 'Relearning',
};

/**
 * Mappe un rating Mnemo (again/hard/good) vers un Grade ts-fsrs.
 * Easy est caché dans l'UI mais conservé pour compatibilité ts-fsrs.
 * Rating.Manual est exclu — Grade = Again | Hard | Good | Easy.
 */
export function ratingToGrade(rating: ReviewRating): Grade {
  switch (rating) {
    case 'again':
      return Rating.Again;
    case 'hard':
      return Rating.Hard;
    case 'good':
      return Rating.Good;
  }
}

/**
 * Calcule le prochain état FSRS d'une carte après une révision.
 * Retourne le nouvel état à persister en base.
 */
export function scheduleCard(card: Card, rating: ReviewRating, reviewedAt: Date): FSRSState {
  const fsrsCard = card.fsrs_state
    ? {
        due: new Date(card.fsrs_state.last_review ?? reviewedAt),
        stability: card.fsrs_state.stability,
        difficulty: card.fsrs_state.difficulty,
        elapsed_days: card.fsrs_state.elapsed_days,
        scheduled_days: card.fsrs_state.scheduled_days,
        reps: card.fsrs_state.reps,
        lapses: card.fsrs_state.lapses,
        state: STATE_MAP[card.fsrs_state.state],
        last_review: card.fsrs_state.last_review
          ? new Date(card.fsrs_state.last_review)
          : null,
      }
    : createEmptyCard(reviewedAt);

  const grade = ratingToGrade(rating);
  const result = f.repeat(fsrsCard, reviewedAt);
  const scheduled = result[grade].card;

  return {
    stability: scheduled.stability,
    difficulty: scheduled.difficulty,
    elapsed_days: scheduled.elapsed_days,
    scheduled_days: scheduled.scheduled_days,
    reps: scheduled.reps,
    lapses: scheduled.lapses,
    state: STATE_REVERSE_MAP[scheduled.state],
    last_review: reviewedAt.toISOString(),
  };
}

/**
 * Retourne la date du prochain rappel basée sur l'état FSRS actuel.
 */
export function getNextReviewDate(fsrsState: FSRSState): Date {
  const lastReview = fsrsState.last_review ? new Date(fsrsState.last_review) : new Date();
  const nextMs = lastReview.getTime() + fsrsState.scheduled_days * 24 * 60 * 60 * 1000;
  return new Date(nextMs);
}
