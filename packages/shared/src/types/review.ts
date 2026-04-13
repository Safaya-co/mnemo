import type { FSRSState } from './fsrs-state.js';

export type ReviewRating = 'again' | 'hard' | 'good';

export type Review = {
  id: string;
  card_id: string;
  user_id: string;
  rating: ReviewRating;
  scheduled_at: string;
  reviewed_at: string;
  fsrs_state: FSRSState;
};

export type ReviewInsert = Omit<Review, 'id'> & {
  id?: string;
};
