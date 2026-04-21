import { describe, expect, it } from 'vitest';
import { scheduleCard, ratingToGrade, getNextReviewDate } from '../scheduler';
import { Rating } from 'ts-fsrs';
import type { Card } from '../../types/index';

const makeCard = (overrides: Partial<Card> = {}): Card => ({
  id: 'card-1',
  deck_id: 'deck-1',
  type: 'basic',
  front: 'Question',
  back: 'Réponse',
  ai_generated: false,
  ai_verified: false,
  fsrs_state: null,
  priority_boost: 0,
  source_text: null,
  source_page: null,
  created_at: new Date().toISOString(),
  ...overrides,
});

describe('ratingToGrade', () => {
  it('mappe again → Rating.Again', () => {
    expect(ratingToGrade('again')).toBe(Rating.Again);
  });
  it('mappe hard → Rating.Hard', () => {
    expect(ratingToGrade('hard')).toBe(Rating.Hard);
  });
  it('mappe good → Rating.Good', () => {
    expect(ratingToGrade('good')).toBe(Rating.Good);
  });
});

describe('scheduleCard', () => {
  it('crée un état FSRS pour une nouvelle carte', () => {
    const card = makeCard();
    const now = new Date();
    const state = scheduleCard(card, 'good', now);

    expect(state.stability).toBeGreaterThan(0);
    expect(state.difficulty).toBeGreaterThan(0);
    expect(state.reps).toBe(1);
    expect(state.last_review).toBe(now.toISOString());
  });

  it('incrémente les reps après une révision', () => {
    const card = makeCard();
    const now = new Date();
    const state1 = scheduleCard(card, 'good', now);
    const card2 = makeCard({ fsrs_state: state1 });
    const state2 = scheduleCard(card2, 'good', now);

    expect(state2.reps).toBe(2);
  });

  it('retourne 0 scheduled_days pour again sur une nouvelle carte', () => {
    const card = makeCard();
    const state = scheduleCard(card, 'again', new Date());
    expect(state.scheduled_days).toBe(0);
  });
});

describe('getNextReviewDate', () => {
  it('calcule correctement la date du prochain rappel', () => {
    const lastReview = new Date('2026-04-13T00:00:00.000Z');
    const state = {
      stability: 5,
      difficulty: 5,
      elapsed_days: 0,
      scheduled_days: 7,
      reps: 1,
      lapses: 0,
      state: 'Review' as const,
      last_review: lastReview.toISOString(),
    };
    const nextReview = getNextReviewDate(state);
    const expected = new Date('2026-04-20T00:00:00.000Z');
    expect(nextReview.getTime()).toBe(expected.getTime());
  });
});
