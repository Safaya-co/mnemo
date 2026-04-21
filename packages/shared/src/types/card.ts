import type { FSRSState } from './fsrs-state';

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
  priority_boost: number;
  source_text: string | null;
  source_page: number | null;
  created_at: string;
};

export type CardInsert = Omit<
  Card,
  'id' | 'created_at' | 'fsrs_state' | 'priority_boost' | 'source_text' | 'source_page'
> & {
  id?: string;
  fsrs_state?: FSRSState | null;
  priority_boost?: number;
  source_text?: string | null;
  source_page?: number | null;
};

export type CardUpdate = Partial<Omit<Card, 'id' | 'deck_id' | 'created_at'>>;
