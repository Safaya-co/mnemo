import type { Card, ReviewRating } from '../types/index.js';

/**
 * Calcule les XP gagnés après une révision.
 * Les XP sont basés sur la stabilité FSRS : une carte difficile (basse stabilité)
 * retenue correctement donne plus d'XP qu'une carte facile.
 * Pas d'XP pour "again", pas de pénalité non plus.
 */
export function calculateXP(card: Card, rating: ReviewRating): number {
  if (rating === 'again') return 0;

  const stability = card.fsrs_state?.stability ?? 1;
  // XP inversement proportionnel à la stabilité : plus c'est fragile, plus ça rapporte
  const baseXP = Math.max(1, Math.round(10 / Math.log(stability + 1)));
  const multiplier = rating === 'hard' ? 0.75 : 1;

  return Math.round(baseXP * multiplier);
}
