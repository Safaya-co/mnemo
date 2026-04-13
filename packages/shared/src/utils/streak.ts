import { daysBetween, startOfDay } from './date.js';

/**
 * Calcule le streak actuel à partir d'une liste de dates de révision.
 * Le streak s'incrémente à la première révision de chaque jour.
 */
export function calculateStreak(reviewDates: Date[]): number {
  if (reviewDates.length === 0) return 0;

  const uniqueDays = [
    ...new Set(reviewDates.map((d) => startOfDay(d).getTime())),
  ].sort((a, b) => b - a); // tri décroissant

  const today = startOfDay(new Date()).getTime();
  const yesterday = today - 24 * 60 * 60 * 1000;

  // Le dernier jour révisé doit être aujourd'hui ou hier
  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const diff = (uniqueDays[i - 1]! - uniqueDays[i]!) / (24 * 60 * 60 * 1000);
    if (diff === 1) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Détermine si le streak freeze doit s'activer.
 * Le freeze s'active si l'utilisateur n'a pas révisé hier mais a révisé avant.
 */
export function shouldFreezeStreak(lastReviewDate: Date | null): boolean {
  if (!lastReviewDate) return false;
  const daysMissed = daysBetween(lastReviewDate, new Date());
  return daysMissed === 1;
}
