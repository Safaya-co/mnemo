import Link from 'next/link';
import type { Route } from 'next';
import type { Metadata } from 'next';
import { DEMO_DECKS, DEMO_SUBJECTS } from '@mnemo/shared/data';

export const metadata: Metadata = {
  title: 'Essaie Mnemo sans t\'inscrire',
  description:
    '5 cartes, 2 minutes, aucune inscription. Teste la méthode FSRS v6 avant de créer ton compte.',
};

export default function DemoIndexPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl">🧠</span>
          <span className="text-xl font-bold text-indigo-600">Mnemo</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link
            href={'/login' as Route}
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            Se connecter
          </Link>
          <Link
            href={'/signup' as Route}
            className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Commencer
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
        <div className="mb-10 text-center">
          <h1 className="mb-3 text-3xl font-bold sm:text-4xl">
            Essaie Mnemo en 2 minutes
          </h1>
          <p className="mx-auto max-w-xl text-lg text-gray-600">
            Choisis une matière, on te propose 5 cartes. Aucune inscription, aucune
            carte bancaire. Découvre pourquoi la répétition espacée fonctionne.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {DEMO_SUBJECTS.map((subject) => {
            const demo = DEMO_DECKS[subject];
            return (
              <Link
                key={subject}
                href={`/demo/${subject}` as Route}
                className="group rounded-2xl border border-gray-200 bg-white p-6 hover:border-indigo-300 hover:shadow-sm transition-all"
              >
                <div className="mb-3 text-4xl">{demo.icon}</div>
                <h2 className="mb-1 text-lg font-bold group-hover:text-indigo-600">
                  {demo.subjectLabel}
                </h2>
                <p className="mb-4 text-sm text-gray-600">{demo.description}</p>
                <p className="text-sm font-semibold text-indigo-600 group-hover:text-indigo-800">
                  Commencer la démo →
                </p>
              </Link>
            );
          })}
        </div>

        <p className="mt-10 text-center text-sm text-gray-500">
          Déjà un compte ?{' '}
          <Link href={'/login' as Route} className="text-indigo-600 hover:underline">
            Se connecter
          </Link>
        </p>
      </main>
    </div>
  );
}
