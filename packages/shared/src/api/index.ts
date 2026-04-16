export { createSupabaseClient } from './client';
export { getDecks, getDeckById, createDeck, updateDeck, deleteDeck } from './decks';
export { getCards, getCardsByDeck, createCard, updateCard, deleteCard } from './cards';
export { createReview, getReviewHistory } from './reviews';
export { createSession, endSession } from './sessions';
export {
  generateCards,
  getUserAPIKeys,
  saveUserAPIKey,
  deleteUserAPIKey,
  verifyAICard,
  verifyAICardsBatch,
} from './ai';
