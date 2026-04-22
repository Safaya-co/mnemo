export { createSupabaseClient } from './client';
export { getUser, updateUser } from './users';
export { getDecks, getDeckById, createDeck, updateDeck, deleteDeck } from './decks';
export {
  getCards,
  getCardsByDeck,
  createCard,
  updateCard,
  deleteCard,
  deleteCards,
  moveCardsToDeck,
} from './cards';
export { createReview, getReviewHistory } from './reviews';
export { createSession, endSession, getSessionHistory } from './sessions';
export {
  generateCards,
  getAICardsUsage,
  getUserAPIKeys,
  saveUserAPIKey,
  deleteUserAPIKey,
  verifyAICard,
  verifyAICardsBatch,
} from './ai';
export type { AICardsUsage } from './ai';
export {
  getMockExam,
  listMockExams,
  createMockExamAttempt,
  getMockExamAttempt,
} from './mock-exams';
