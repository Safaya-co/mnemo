import { describe, expect, it } from 'vitest';
import { getCardMasteryCategory, calculateMasteryPercent } from '../mastery';
import type { Card } from '../../types/index';

const makeCard = (overrides: Partial<Card> = {}): Card => ({
  id: 'card-1',
  deck_id: 'deck-1',
  type: 'basic',
  front: 'Q',
  back: 'A',
  ai_generated: false,
  ai_verified: false,
  fsrs_state: null,
  priority_boost: 0,
  source_text: null,
  source_page: null,
  created_at: new Date().toISOString(),
  ...overrides,
});

const fsrs = (stability: number, reps: number) => ({
  stability,
  difficulty: 5,
  elapsed_days: 0,
  scheduled_days: 1,
  reps,
  lapses: 0,
  state: 'Review' as const,
  last_review: new Date().toISOString(),
});

describe('getCardMasteryCategory', () => {
  it('retourne "new" pour une carte sans fsrs_state', () => {
    expect(getCardMasteryCategory(makeCard())).toBe('new');
  });

  it('retourne "new" pour une carte avec 0 reps', () => {
    expect(getCardMasteryCategory(makeCard({ fsrs_state: fsrs(0, 0) }))).toBe('new');
  });

  it('retourne "learning" pour stabilité < 21', () => {
    expect(getCardMasteryCategory(makeCard({ fsrs_state: fsrs(10, 3) }))).toBe('learning');
  });

  it('retourne "mastered" pour stabilité >= 21', () => {
    expect(getCardMasteryCategory(makeCard({ fsrs_state: fsrs(30, 5) }))).toBe('mastered');
  });

  it('retourne "mastered" pour stabilité exactement 21', () => {
    expect(getCardMasteryCategory(makeCard({ fsrs_state: fsrs(21, 4) }))).toBe('mastered');
  });
});

describe('calculateMasteryPercent', () => {
  it('retourne 0 pour un deck vide', () => {
    expect(calculateMasteryPercent([])).toBe(0);
  });

  it('retourne 0 si aucune carte n\'est maîtrisée', () => {
    const cards = [makeCard(), makeCard({ fsrs_state: fsrs(5, 2) })];
    expect(calculateMasteryPercent(cards)).toBe(0);
  });

  it('retourne 100 si toutes les cartes sont maîtrisées', () => {
    const cards = [
      makeCard({ fsrs_state: fsrs(30, 5) }),
      makeCard({ fsrs_state: fsrs(50, 8) }),
    ];
    expect(calculateMasteryPercent(cards)).toBe(100);
  });

  it('calcule correctement un pourcentage partiel', () => {
    const cards = [
      makeCard({ fsrs_state: fsrs(30, 5) }), // mastered
      makeCard({ fsrs_state: fsrs(5, 2) }),   // learning
      makeCard(),                              // new
    ];
    expect(calculateMasteryPercent(cards)).toBe(33); // 1/3
  });
});
