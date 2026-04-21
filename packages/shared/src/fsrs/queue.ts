import type { Card } from '../types/index';
import { getNextReviewDate } from './scheduler';

type CardPriority = 'overdue' | 'due' | 'new';

function getCardPriority(card: Card, now: Date): CardPriority {
  if (!card.fsrs_state) return 'new';
  const nextReview = getNextReviewDate(card.fsrs_state);
  const diffMs = nextReview.getTime() - now.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  if (diffDays < -1) return 'overdue';
  if (diffDays <= 1) return 'due';
  return 'new';
}

/**
 * Trie les cartes par priorité de révision :
 * boost > 0 (en tête) → overdue (stabilité croissante) → due → new
 * Intercale 1 nouvelle carte pour 5 révisions.
 */
export function sortCardsByPriority(cards: Card[], now: Date = new Date()): Card[] {
  const boostedCards = cards
    .filter((c) => (c.priority_boost ?? 0) > 0)
    .sort((a, b) => (b.priority_boost ?? 0) - (a.priority_boost ?? 0));

  const normalCards = cards.filter((c) => (c.priority_boost ?? 0) === 0);

  const overdue = normalCards
    .filter((c) => getCardPriority(c, now) === 'overdue')
    .sort((a, b) => (a.fsrs_state?.stability ?? 0) - (b.fsrs_state?.stability ?? 0));

  const due = normalCards.filter((c) => getCardPriority(c, now) === 'due');
  const newCards = normalCards.filter((c) => getCardPriority(c, now) === 'new');

  // Intercaler les nouvelles cartes : 1 nouvelle pour 5 révisions
  const reviews = [...overdue, ...due];
  const result: Card[] = [...boostedCards];
  let newIndex = 0;

  for (let i = 0; i < reviews.length; i++) {
    result.push(reviews[i]!);
    if ((i + 1) % 5 === 0 && newIndex < newCards.length) {
      result.push(newCards[newIndex]!);
      newIndex++;
    }
  }

  // Ajouter les nouvelles cartes restantes à la fin
  while (newIndex < newCards.length) {
    result.push(newCards[newIndex]!);
    newIndex++;
  }

  return result;
}
