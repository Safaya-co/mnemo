import type { Card } from '../types/index.js';
import { FSRS_DEFAULTS } from '../constants/index.js';

/**
 * Sélectionne les cartes les plus critiques pour une session de rattrapage.
 * Trie par stabilité FSRS croissante (les plus fragiles en premier).
 * Exclut les nouvelles cartes (jamais vues).
 */
export function selectCatchupCards(
  cards: Card[],
  maxCards: number = FSRS_DEFAULTS.CATCHUP_MAX_CARDS,
): Card[] {
  const seenCards = cards.filter((c) => c.fsrs_state !== null && c.fsrs_state.reps > 0);

  return seenCards
    .sort((a, b) => (a.fsrs_state?.stability ?? 0) - (b.fsrs_state?.stability ?? 0))
    .slice(0, maxCards);
}
