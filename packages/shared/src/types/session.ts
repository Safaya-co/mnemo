export type Session = {
  id: string;
  user_id: string;
  started_at: string;
  ended_at: string | null;
  cards_reviewed: number;
  cards_correct: number;
};

export type SessionInsert = Omit<Session, 'id'> & {
  id?: string;
};
