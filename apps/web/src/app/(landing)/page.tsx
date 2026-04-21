import Link from 'next/link';
import type { Route } from 'next';
import { WaitlistForm } from './waitlist-form';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Header />
      <Hero />
      <Problem />
      <Features />
      <HowItWorks />
      <Waitlist />
      <Footer />
    </div>
  );
}

function Header() {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
      <div className="flex items-center gap-2">
        <span className="text-2xl">🧠</span>
        <span className="text-xl font-bold text-indigo-600">Mnemo</span>
      </div>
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
  );
}

function Hero() {
  return (
    <section className="mx-auto max-w-4xl px-6 py-16 text-center sm:py-24">
      <div className="mb-6 inline-block rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-700">
        Bêta fermée · Printemps 2026
      </div>
      <h1 className="mb-6 text-4xl font-bold leading-tight tracking-tight text-gray-900 sm:text-5xl md:text-6xl">
        Révise moins.
        <br />
        <span className="text-indigo-600">Retiens plus.</span>
      </h1>
      <p className="mx-auto mb-8 max-w-2xl text-lg text-gray-600 sm:text-xl">
        Mnemo combine la répétition espacée FSRS v6 et l&apos;IA pour transformer tes cours
        en flashcards et planifier tes révisions au bon moment. Conçu pour les étudiants
        PASS et médecine.
      </p>
      <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          href={'/demo' as Route}
          className="w-full rounded-lg bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white hover:bg-indigo-700 transition-colors sm:w-auto"
        >
          Essayer sans compte
        </Link>
        <Link
          href={'/signup' as Route}
          className="w-full rounded-lg border border-gray-300 px-6 py-3.5 text-base font-semibold text-gray-700 hover:bg-gray-50 transition-colors sm:w-auto"
        >
          Créer mon compte
        </Link>
      </div>
      <p className="mt-6 text-sm text-gray-500">
        5 cartes, 2 minutes · Aucune inscription requise
      </p>
    </section>
  );
}

function Problem() {
  const points = [
    {
      icon: '⏰',
      title: 'Le temps qui manque',
      description:
        "Les cours s'accumulent, les examens approchent, et tu révises au dernier moment des fiches que tu oublies en 48h.",
    },
    {
      icon: '🎯',
      title: "L'oubli qui frappe au pire moment",
      description:
        "Tu as tout relu 3 fois, mais le jour J, les détails s'effacent. Le problème n'est pas ton intelligence, c'est ta méthode.",
    },
    {
      icon: '🔥',
      title: "L'épuisement qui s'installe",
      description:
        'Réviser 6h par jour sans savoir si ça paye, c\'est la recette du burnout. Il existe une méthode plus efficace.',
    },
  ];

  return (
    <section className="bg-gray-50 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className="mb-4 text-3xl font-bold sm:text-4xl">
            Réviser mieux, pas plus
          </h2>
          <p className="text-lg text-gray-600">
            Les études montrent que 90 % des étudiants utilisent des méthodes inefficaces
            (relecture, surlignage). Mnemo change ça.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-3">
          {points.map((point) => (
            <div
              key={point.title}
              className="rounded-2xl border border-gray-200 bg-white p-6"
            >
              <div className="mb-3 text-3xl">{point.icon}</div>
              <h3 className="mb-2 text-lg font-bold">{point.title}</h3>
              <p className="text-sm text-gray-600">{point.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Features() {
  const features = [
    {
      icon: '🧠',
      title: 'FSRS v6 — le meilleur algorithme SRS',
      description:
        "L'algorithme de répétition espacée le plus avancé au monde. Il calcule pour chaque carte le moment optimal de ta prochaine révision, basé sur la science cognitive.",
    },
    {
      icon: '🤖',
      title: 'IA multi-provider (Gemini, OpenAI, Mistral)',
      description:
        "Colle ton cours → obtiens des flashcards en 30 secondes. Chaque carte IA est marquée « à vérifier » pour garantir la qualité.",
    },
    {
      icon: '🎯',
      title: '3 boutons, pas 4',
      description:
        'Pas su / Hésité / Su. Pas de hiérarchie confuse comme Anki. Transitions entre cartes en moins de 300 ms.',
    },
    {
      icon: '📊',
      title: 'Des stats qui veulent dire quelque chose',
      description:
        'Ta maîtrise réelle par matière (mesurée par FSRS), ton streak, ta courbe de rétention, ton indicateur de préparation à l\'examen.',
    },
    {
      icon: '💚',
      title: "L'app qui pardonne",
      description:
        "Raté 3 jours ? Pas de bloc de 800 cartes à rattraper. Mnemo sélectionne les 30 plus importantes et t'accueille sans culpabilisation.",
    },
    {
      icon: '🔐',
      title: 'BYOK et données chiffrées',
      description:
        'Utilise ta propre clé API (Gemini, OpenAI, Mistral) ou notre fallback. Les clés sont chiffrées AES-256-GCM. Tes données restent tes données.',
    },
  ];

  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className="mb-4 text-3xl font-bold sm:text-4xl">
            Pensé pour les étudiants sérieux
          </h2>
          <p className="text-lg text-gray-600">
            Pas un gadget. Une méthode ancrée dans la science cognitive et l&apos;expérience
            des meilleurs étudiants PASS.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-gray-200 p-6 hover:border-indigo-300 hover:shadow-sm transition-all"
            >
              <div className="mb-3 text-3xl">{feature.icon}</div>
              <h3 className="mb-2 text-lg font-bold">{feature.title}</h3>
              <p className="text-sm text-gray-600">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      n: '1',
      title: 'Importe tes cours',
      description:
        'Colle un texte, uploade un PDF, ou enregistre un cours audio. Mnemo transforme tout en flashcards.',
    },
    {
      n: '2',
      title: 'Révise 10 à 30 min/jour',
      description:
        "L'algorithme FSRS te montre les bonnes cartes au bon moment. Pas de listes infinies à rattraper.",
    },
    {
      n: '3',
      title: 'Vois ta progression réelle',
      description:
        'Maîtrise par matière, courbe de rétention, indicateur de préparation. Tu sais où tu en es.',
    },
  ];

  return (
    <section className="bg-gray-50 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className="mb-4 text-3xl font-bold sm:text-4xl">Comment ça marche ?</h2>
          <p className="text-lg text-gray-600">3 étapes, 60 secondes pour commencer.</p>
        </div>
        <div className="grid gap-8 sm:grid-cols-3">
          {steps.map((step) => (
            <div key={step.n} className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-xl font-bold text-white">
                {step.n}
              </div>
              <h3 className="mb-2 text-lg font-bold">{step.title}</h3>
              <p className="text-sm text-gray-600">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Waitlist() {
  return (
    <section id="waitlist" className="py-16 sm:py-24">
      <div className="mx-auto max-w-3xl px-6 text-center">
        <div className="mb-4 inline-block rounded-full bg-indigo-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-700">
          Places limitées
        </div>
        <h2 className="mb-4 text-3xl font-bold sm:text-4xl">
          Rejoins la bêta fermée
        </h2>
        <p className="mb-8 text-lg text-gray-600">
          Nous ouvrons Mnemo à un petit groupe d&apos;étudiants PASS et médecine pour
          itérer avec eux. Laisse ton email, on te contacte dès qu&apos;une place se libère.
        </p>
        <div className="flex justify-center">
          <WaitlistForm source="landing_hero" />
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-gray-200 py-8 text-sm text-gray-500">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
        <div className="flex items-center gap-2">
          <span>🧠</span>
          <span className="font-semibold text-gray-700">Mnemo</span>
          <span>© 2026</span>
        </div>
        <div className="flex items-center gap-5">
          <Link href={'/login' as Route} className="hover:text-gray-900 transition-colors">
            Se connecter
          </Link>
          <Link href={'/signup' as Route} className="hover:text-gray-900 transition-colors">
            S&apos;inscrire
          </Link>
          <a
            href="mailto:hello@mnemo.app"
            className="hover:text-gray-900 transition-colors"
          >
            Contact
          </a>
        </div>
      </div>
    </footer>
  );
}
