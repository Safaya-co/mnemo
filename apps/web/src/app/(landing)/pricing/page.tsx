import Link from 'next/link';
import type { Route } from 'next';
import type { Metadata } from 'next';
import { FREEMIUM_LIMITS } from '@mnemo/shared/constants';
import { UpgradeButton } from './upgrade-button';

export const metadata: Metadata = {
  title: 'Tarifs — Gratuit ou Pro',
  description:
    'Mnemo est gratuit pour démarrer. Passe à Pro pour des générations IA illimitées, l\'import audio/vidéo et le coach adaptatif. 4,99 €/mois.',
};

type FeatureRow = {
  name: string;
  free: string | boolean;
  pro: string | boolean;
  highlight?: boolean;
};

const FEATURES: FeatureRow[] = [
  { name: 'Algorithme FSRS v6', free: true, pro: true },
  { name: 'Decks & cartes illimités', free: true, pro: true },
  { name: 'Révisions illimitées', free: true, pro: true },
  { name: 'Stats de progression', free: true, pro: true },
  { name: 'Streak + XP + mastery', free: true, pro: true },
  {
    name: 'Cartes IA par mois',
    free: `${FREEMIUM_LIMITS.AI_CARDS_PER_MONTH} cartes`,
    pro: 'Illimité',
    highlight: true,
  },
  { name: 'BYOK (ta clé API)', free: true, pro: true },
  { name: 'Import PDF', free: 'Jusqu\'à 10 Mo', pro: 'Jusqu\'à 50 Mo' },
  {
    name: 'Import audio / vidéo',
    free: false,
    pro: `Jusqu'à ${FREEMIUM_LIMITS.AUDIO_MAX_DURATION_MINUTES_PRO / 60}h`,
  },
  { name: 'Tuteur « Explique-moi »', free: false, pro: true, highlight: true },
  { name: 'Examens blancs calibrés', free: false, pro: true, highlight: true },
  { name: 'Mnemo Coach (planning)', free: false, pro: true },
  { name: 'Rétention cible ajustable', free: false, pro: true },
  { name: 'Support prioritaire', free: false, pro: true },
];

export default function PricingPage() {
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

      <section className="mx-auto max-w-4xl px-6 pt-12 pb-8 text-center sm:pt-16">
        <h1 className="mb-4 text-4xl font-bold tracking-tight sm:text-5xl">
          Gratuit pour commencer.
          <br />
          <span className="text-indigo-600">Pro quand tu es prêt.</span>
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-gray-600">
          Pas de carte bancaire pour démarrer. Tu peux révérer toute ta promo avec
          l&apos;offre gratuite. Passe à Pro pour l&apos;IA illimitée et les features
          avancées.
        </p>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-16">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Gratuit */}
          <div className="rounded-2xl border border-gray-200 bg-white p-8">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
              Gratuit
            </h2>
            <div className="mb-6">
              <span className="text-5xl font-bold">0 €</span>
              <span className="ml-2 text-gray-500">/ mois</span>
            </div>
            <p className="mb-6 text-sm text-gray-600">
              Tout ce qu&apos;il te faut pour tester la méthode FSRS et réviser efficacement.
            </p>
            <Link
              href={'/signup' as Route}
              className="mb-8 block w-full rounded-lg border border-gray-300 py-3 text-center font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Créer mon compte gratuit
            </Link>
            <ul className="space-y-3 text-sm">
              <FeatureLine included>Algorithme FSRS v6</FeatureLine>
              <FeatureLine included>Decks & cartes illimités</FeatureLine>
              <FeatureLine included>
                {FREEMIUM_LIMITS.AI_CARDS_PER_MONTH} cartes IA / mois
              </FeatureLine>
              <FeatureLine included>BYOK (ta propre clé API)</FeatureLine>
              <FeatureLine included>Import PDF jusqu&apos;à 10 Mo</FeatureLine>
              <FeatureLine included>Stats complètes & streak</FeatureLine>
            </ul>
          </div>

          {/* Pro */}
          <div className="relative rounded-2xl border-2 border-indigo-500 bg-gradient-to-b from-indigo-50 to-white p-8 shadow-sm">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
              Recommandé
            </div>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-indigo-600">
              Pro
            </h2>
            <div className="mb-6">
              <span className="text-5xl font-bold">4,99 €</span>
              <span className="ml-2 text-gray-500">/ mois</span>
            </div>
            <p className="mb-6 text-sm text-gray-600">
              Pour les étudiants sérieux qui veulent la méthode complète et l&apos;IA
              illimitée.
            </p>
            <UpgradeButton />
            <div className="mb-8" />
            <noscript>
              <Link
                href={'/signup?plan=pro' as Route}
                className="mb-8 block w-full rounded-lg bg-indigo-600 py-3 text-center font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                Passer à Pro
              </Link>
            </noscript>
            <ul className="space-y-3 text-sm">
              <FeatureLine included highlight>
                Cartes IA illimitées
              </FeatureLine>
              <FeatureLine included highlight>
                Import audio / vidéo jusqu&apos;à 4h
              </FeatureLine>
              <FeatureLine included highlight>
                Tuteur « Explique-moi » contextuel
              </FeatureLine>
              <FeatureLine included highlight>
                Examens blancs calibrés par fac
              </FeatureLine>
              <FeatureLine included>Mnemo Coach (planning adaptatif)</FeatureLine>
              <FeatureLine included>Rétention cible ajustable</FeatureLine>
              <FeatureLine included>Support prioritaire</FeatureLine>
            </ul>
          </div>
        </div>

        <p className="mx-auto mt-8 max-w-2xl text-center text-sm text-gray-500">
          Annulation en 2 clics · Remboursement sous 30 jours · Facturation sécurisée
          par Stripe
        </p>
      </section>

      <section className="bg-gray-50 py-16">
        <div className="mx-auto max-w-4xl px-6">
          <h2 className="mb-8 text-center text-2xl font-bold sm:text-3xl">
            Comparaison détaillée
          </h2>
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold text-gray-700">
                    Feature
                  </th>
                  <th className="px-6 py-4 text-center font-semibold text-gray-700">
                    Gratuit
                  </th>
                  <th className="px-6 py-4 text-center font-semibold text-indigo-600">
                    Pro
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {FEATURES.map((row) => (
                  <tr key={row.name} className={row.highlight ? 'bg-indigo-50/30' : ''}>
                    <td className="px-6 py-3.5 text-gray-700">{row.name}</td>
                    <td className="px-6 py-3.5 text-center">
                      <CellValue value={row.free} />
                    </td>
                    <td className="px-6 py-3.5 text-center">
                      <CellValue value={row.pro} highlight />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="mb-4 text-3xl font-bold sm:text-4xl">
            Prêt à réviser autrement ?
          </h2>
          <p className="mb-8 text-lg text-gray-600">
            Commence gratuitement. Passe à Pro quand tu veux. Annule quand tu veux.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={'/signup' as Route}
              className="w-full rounded-lg bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white hover:bg-indigo-700 transition-colors sm:w-auto"
            >
              Créer mon compte gratuit
            </Link>
            <Link
              href={'/' as Route}
              className="w-full rounded-lg border border-gray-300 px-6 py-3.5 text-base font-semibold text-gray-700 hover:bg-gray-50 transition-colors sm:w-auto"
            >
              Non merci, je préfère rester gratuit
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-200 py-8 text-sm text-gray-500">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <div className="flex items-center gap-2">
            <span>🧠</span>
            <span className="font-semibold text-gray-700">Mnemo</span>
            <span>© 2026</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:text-gray-900 transition-colors">
              Accueil
            </Link>
            <Link href={'/login' as Route} className="hover:text-gray-900 transition-colors">
              Se connecter
            </Link>
            <a href="mailto:hello@mnemo.app" className="hover:text-gray-900 transition-colors">
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureLine({
  children,
  included,
  highlight,
}: {
  children: React.ReactNode;
  included?: boolean;
  highlight?: boolean;
}) {
  return (
    <li className="flex items-start gap-2">
      <span
        className={`mt-0.5 shrink-0 ${
          included ? (highlight ? 'text-indigo-600' : 'text-green-600') : 'text-gray-300'
        }`}
      >
        {included ? '✓' : '·'}
      </span>
      <span className={included ? 'text-gray-700' : 'text-gray-400 line-through'}>
        {children}
      </span>
    </li>
  );
}

function CellValue({
  value,
  highlight,
}: {
  value: string | boolean;
  highlight?: boolean;
}) {
  if (value === true) {
    return <span className={highlight ? 'text-indigo-600' : 'text-green-600'}>✓</span>;
  }
  if (value === false) {
    return <span className="text-gray-300">—</span>;
  }
  return (
    <span className={`font-medium ${highlight ? 'text-indigo-700' : 'text-gray-700'}`}>
      {value}
    </span>
  );
}
