export type Deck = {
  id: string;
  user_id: string;
  name: string;
  icon: string | null;
  color: string | null;
  subject: string | null;
  created_at: string;
};

export type DeckInsert = Omit<Deck, 'id' | 'created_at'> & {
  id?: string;
};

export type DeckUpdate = Partial<Omit<Deck, 'id' | 'user_id' | 'created_at'>>;
