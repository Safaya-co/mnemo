import type { Card } from '../types/index.js';
import { FSRS_DEFAULTS } from '../constants/index.js';

type MasteryCategory = 'mastered' | 'learning' | 'new';

/**
 * Catégorise une carte selon son état de maîtrise.
 */
export function getCardMasteryCategory(card: Card): MasteryCategory {
  if (!card.fsrs_state || card.fsrs_state.reps === 0) return 'new';
  if (card.fsrs_state.stability >= 21) return 'mastered'; // > 3 semaines de stabilité
  return 'learning';
}

/**
 * Calcule le pourcentage de maîtrise d'un deck.
 * Basé sur la rétention FSRS moyenne des cartes.
 */
export function calculateMasteryPercent(cards: Card[]): number {
  if (cards.length === 0) return 0;

  const masteredCount = cards.filter(
    (c) => getCardMasteryCategory(c) === 'mastered',
  ).length;

  return Math.round((masteredCount / cards.length) * 100);
}
