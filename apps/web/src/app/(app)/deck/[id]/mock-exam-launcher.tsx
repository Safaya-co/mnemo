import Link from 'next/link';
import type { Route } from 'next';

export function MockExamLauncher({
  deckId,
  cardCount,
  isPro,
  hasFaculty,
}: {
  deckId: string;
  cardCount: number;
  isPro: boolean;
  hasFaculty: boolean;
}) {
  if (!isPro) {
    return (
      <Link
        href={'/pricing' as Route}
        className="text-xs text-gray-500 hover:text-indigo-600 border border-dashed border-gray-300 rounded-lg px-3 py-1.5 transition-colors"
      >
        📝 Examen blanc — Pro
      </Link>
    );
  }

  if (!hasFaculty) {
    return (
      <Link
        href={'/settings' as Route}
        className="text-xs text-amber-700 hover:text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 transition-colors"
      >
        📝 Choisis ta fac pour lancer un examen
      </Link>
    );
  }

  const disabled = cardCount < 5;

  return (
    <Link
      href={disabled ? '#' : (`/deck/${deckId}/mock-exams` as Route)}
      aria-disabled={disabled}
      className={`text-xs font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-lg px-3 py-1.5 transition-colors ${
        disabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''
      }`}
      title={disabled ? 'Au moins 5 cartes requises' : undefined}
    >
      📝 Examens blancs
    </Link>
  );
}
