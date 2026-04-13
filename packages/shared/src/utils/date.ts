/**
 * Retourne le début du jour (minuit) pour une date donnée.
 */
export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Vérifie si une date est aujourd'hui.
 */
export function isToday(date: Date): boolean {
  const today = startOfDay(new Date());
  const d = startOfDay(date);
  return today.getTime() === d.getTime();
}

/**
 * Nombre de jours entiers entre deux dates.
 */
export function daysBetween(a: Date, b: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.floor(Math.abs(startOfDay(b).getTime() - startOfDay(a).getTime()) / msPerDay);
}

/**
 * Formate une date en français (ex: "13 avril 2026").
 */
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
