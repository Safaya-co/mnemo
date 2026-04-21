import { describe, expect, it } from 'vitest';
import { calculateXP } from '../xp';
import type { Card } from '../../types/index';

const makeCard = (stability: number | null = null): Card => ({
  id: 'card-1',
  deck_id: 'deck-1',
  type: 'basic',
  front: 'Q',
  back: 'A',
  ai_generated: false,
  ai_verified: false,
  fsrs_state: stability !== null
    ? { stability, difficulty: 5, elapsed_days: 0, scheduled_days: 1, reps: 1, lapses: 0, state: 'Review' as const, last_review: new Date().toISOString() }
    : null,
  priority_boost: 0,
  source_text: null,
  source_page: null,
  created_at: new Date().toISOString(),
});

describe('calculateXP', () => {
  it('retourne 0 pour again', () => {
    expect(calculateXP(makeCard(5), 'again')).toBe(0);
  });

  it('retourne des XP positifs pour good', () => {
    const xp = calculateXP(makeCard(5), 'good');
    expect(xp).toBeGreaterThan(0);
  });

  it('donne moins d\'XP pour hard que good', () => {
    const card = makeCard(5);
    const good = calculateXP(card, 'good');
    const hard = calculateXP(card, 'hard');
    expect(hard).toBeLessThan(good);
  });

  it('donne plus d\'XP pour une carte avec faible stabilité', () => {
    const fragile = calculateXP(makeCard(1), 'good');
    const solide = calculateXP(makeCard(100), 'good');
    expect(fragile).toBeGreaterThan(solide);
  });

  it('gère la carte sans fsrs_state (stabilité par défaut)', () => {
    const xp = calculateXP(makeCard(), 'good');
    expect(xp).toBeGreaterThan(0);
  });

  it('retourne au minimum 1 XP pour good', () => {
    const xp = calculateXP(makeCard(1000), 'good');
    expect(xp).toBeGreaterThanOrEqual(1);
  });
});
