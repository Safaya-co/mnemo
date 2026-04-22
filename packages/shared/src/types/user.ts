export type User = {
  id: string;
  email: string;
  created_at: string;
  streak_count: number;
  streak_freeze_available: boolean;
  daily_goal: number;
  exam_date: string | null;
  fsrs_params: Record<string, unknown> | null;
  faculty: string | null;
};

export type UserInsert = Omit<User, 'id' | 'created_at' | 'streak_count' | 'streak_freeze_available'> & {
  id?: string;
};

export type UserUpdate = Partial<Omit<User, 'id' | 'created_at'>>;
