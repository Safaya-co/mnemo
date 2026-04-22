// Limites freemium
export const FREEMIUM_LIMITS = {
  AI_CARDS_PER_MONTH: 60,
  AUDIO_MAX_DURATION_MINUTES: 120, // 2h
  AUDIO_MAX_DURATION_MINUTES_PRO: 240, // 4h
} as const;

// Defaults FSRS
export const FSRS_DEFAULTS = {
  TARGET_RETENTION: 0.9,
  CATCHUP_MAX_CARDS: 30,
  NEW_CARDS_RATIO: 1 / 5, // 1 nouvelle pour 5 révisions
} as const;

// Objectif quotidien
export const DAILY_GOAL_OPTIONS = [10, 20, 30, 50] as const;
export const DAILY_GOAL_DEFAULT = 20;

// Sessions
export const SESSION_DURATIONS_MINUTES = [5, 15, 25] as const;

// Performance
export const PERF = {
  CARD_TRANSITION_MS: 300,
  SCREEN_LOAD_MS: 500,
  SKELETON_THRESHOLD_MS: 200,
} as const;

// Couleurs des boutons de révision
export const REVIEW_BUTTON_COLORS = {
  again: '#EF4444', // rouge
  hard: '#F97316',  // orange
  good: '#22C55E',  // vert
} as const;

export { FACULTIES, getFacultyById } from './faculties';
export type { Faculty, FacultyScoring } from './faculties';

// Défauts examens blancs
export const MOCK_EXAM_DEFAULTS = {
  QUESTION_COUNT: 20,
  TIME_PER_QUESTION_SECONDS: 90, // 1.5 min/QCM
} as const;
