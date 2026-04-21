import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Route } from 'next';
import type { Metadata } from 'next';
import { DEMO_DECKS, DEMO_SUBJECTS, type DemoSubject } from '@mnemo/shared/data';
import { DemoSession } from './demo-session';

type PageProps = {
  params: Promise<{ subject: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { subject } = await params;
  const demo = DEMO_DECKS[subject as DemoSubject];
  if (!demo) return { title: 'Démo' };
  return {
    title: `Démo ${demo.subjectLabel}`,
    description: demo.description,
  };
}

export default async function DemoSessionPage({ params }: PageProps) {
  const { subject } = await params;

  if (!DEMO_SUBJECTS.includes(subject as DemoSubject)) {
    notFound();
  }

  const demo = DEMO_DECKS[subject as DemoSubject];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl">🧠</span>
          <span className="font-bold text-indigo-600">Mnemo</span>
          <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">
            Démo
          </span>
        </Link>
        <Link
          href={'/signup' as Route}
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
        >
          Créer mon compte
        </Link>
      </header>

      <DemoSession demo={demo} />
    </div>
  );
}
