export type MockExamChoice = {
  letter: 'A' | 'B' | 'C' | 'D' | 'E';
  text: string;
  correct: boolean;
};

export type MockExamQuestion = {
  id: string;
  exam_id: string;
  position: number;
  stem: string;
  choices: MockExamChoice[];
  subject: string | null;
  source_card_id: string | null;
  explanation: string | null;
};

export type MockExam = {
  id: string;
  user_id: string;
  deck_id: string | null;
  faculty: string | null;
  title: string;
  question_count: number;
  time_per_question_seconds: number;
  created_at: string;
};

export type MockExamAttempt = {
  id: string;
  exam_id: string;
  user_id: string;
  started_at: string;
  completed_at: string | null;
  duration_seconds: number | null;
  score: number | null;
  score_per_subject: Record<string, number> | null;
};

export type MockExamAnswer = {
  id: string;
  attempt_id: string;
  question_id: string;
  selected_letters: string[];
  is_correct: boolean | null;
  time_spent_seconds: number | null;
};
