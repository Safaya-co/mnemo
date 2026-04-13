import type { FSRSState } from './fsrs-state.js';

export type CardType = 'basic' | 'cloze' | 'image_occlusion';

export type Card = {
  id: string;
  deck_id: string;
  type: CardType;
  front: string;
  back: string;
  ai_generated: boolean;
  ai_verified: boolean;
  fsrs_state: FSRSState | null;
  created_at: string;
};

export type CardInsert = Omit<Card, 'id' | 'created_at' | 'fsrs_state'> & {
  id?: string;
  fsrs_state?: FSRSState | null;
};

export type CardUpdate = Partial<Omit<Card, 'id' | 'deck_id' | 'created_at'>>;
