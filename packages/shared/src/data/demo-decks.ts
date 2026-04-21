import type { SupabaseClient } from '../api/client';
import type { Deck } from '../types/index';

export type DemoSubject = 'medecine' | 'droit' | 'langues' | 'sciences';

type DemoCard = {
  front: string;
  back: string;
};

export type DemoDeck = {
  subject: DemoSubject;
  name: string;
  icon: string;
  color: string;
  subjectLabel: string;
  description: string;
  cards: DemoCard[];
};

export const DEMO_DECKS: Record<DemoSubject, DemoDeck> = {
  medecine: {
    subject: 'medecine',
    name: 'Anatomie — démo',
    icon: '🦴',
    color: '#3B82F6',
    subjectLabel: 'Médecine',
    description: '5 cartes pour tester la révision en anatomie.',
    cards: [
      {
        front: 'Quels sont les os de la jambe ?',
        back: 'Le tibia (médial) et le péroné (fibula, latéral).',
      },
      {
        front: 'Combien de vertèbres lombaires possède la colonne humaine ?',
        back: '5 vertèbres lombaires (L1 à L5).',
      },
      {
        front: 'Quelle artère vascularise le cerveau en avant ?',
        back: "L'artère cérébrale antérieure, branche de la carotide interne.",
      },
      {
        front: 'Où se situe le foramen ovale ?',
        back: "Dans la grande aile du sphénoïde. Il laisse passer le nerf mandibulaire (V3).",
      },
      {
        front: 'Combien de paires de nerfs crâniens existe-t-il ?',
        back: '12 paires de nerfs crâniens (de I à XII).',
      },
    ],
  },
  droit: {
    subject: 'droit',
    name: 'Droit constitutionnel — démo',
    icon: '⚖️',
    color: '#8B5CF6',
    subjectLabel: 'Droit',
    description: '5 cartes pour tester la révision en droit constitutionnel.',
    cards: [
      {
        front: 'En quelle année la Cinquième République a-t-elle été fondée ?',
        back: '1958, sous l\'impulsion du général de Gaulle.',
      },
      {
        front: "Quelle est la durée du mandat du Président de la République française ?",
        back: '5 ans depuis la réforme de 2000 (quinquennat).',
      },
      {
        front: 'Quel article de la Constitution permet les pouvoirs exceptionnels ?',
        back: "L'article 16 de la Constitution de 1958.",
      },
      {
        front: "Qui contrôle la constitutionnalité des lois en France ?",
        back: 'Le Conseil constitutionnel (créé en 1958).',
      },
      {
        front: "Quelle est la hiérarchie des normes en droit français ?",
        back: 'Constitution > Traités internationaux > Lois > Règlements (pyramide de Kelsen).',
      },
    ],
  },
  langues: {
    subject: 'langues',
    name: 'Anglais — vocabulaire démo',
    icon: '🇬🇧',
    color: '#EF4444',
    subjectLabel: 'Langues',
    description: "5 cartes pour tester la révision de vocabulaire anglais.",
    cards: [
      {
        front: 'Ubiquitous',
        back: "Omniprésent — présent partout à la fois.",
      },
      {
        front: 'To procrastinate',
        back: 'Procrastiner — repousser quelque chose à plus tard.',
      },
      {
        front: 'Serendipity',
        back: "Heureux hasard, découverte fortuite et agréable.",
      },
      {
        front: 'To overcome',
        back: 'Surmonter, vaincre (une difficulté, une peur).',
      },
      {
        front: 'Eventually',
        back: 'Finalement, à la fin (faux-ami : ≠ « éventuellement »).',
      },
    ],
  },
  sciences: {
    subject: 'sciences',
    name: 'Chimie — démo',
    icon: '🧪',
    color: '#10B981',
    subjectLabel: 'Sciences',
    description: '5 cartes pour tester la révision en chimie.',
    cards: [
      {
        front: 'Quel est le pH de l\'eau pure à 25°C ?',
        back: 'pH = 7 (neutre).',
      },
      {
        front: "Quelle est la formule chimique de l'acide sulfurique ?",
        back: 'H₂SO₄.',
      },
      {
        front: 'Combien de protons contient un atome de carbone ?',
        back: '6 protons (numéro atomique Z = 6).',
      },
      {
        front: 'Quelle est la loi qui relie pression, volume et température d\'un gaz parfait ?',
        back: 'PV = nRT (loi des gaz parfaits).',
      },
      {
        front: "Qu'est-ce qu'un isotope ?",
        back: "Des atomes d'un même élément ayant le même nombre de protons mais un nombre de neutrons différent.",
      },
    ],
  },
};

export const DEMO_SUBJECTS: DemoSubject[] = ['medecine', 'droit', 'langues', 'sciences'];

export async function createDemoDeck(
  client: SupabaseClient,
  userId: string,
  subject: DemoSubject,
): Promise<Deck> {
  const demo = DEMO_DECKS[subject];

  const { data: deck, error: deckError } = await client
    .from('decks')
    .insert({
      user_id: userId,
      name: demo.name,
      subject: demo.subjectLabel,
      icon: demo.icon,
      color: demo.color,
    })
    .select()
    .single();

  if (deckError) throw deckError;

  const cardsToInsert = demo.cards.map((card) => ({
    deck_id: deck.id,
    type: 'basic' as const,
    front: card.front,
    back: card.back,
    ai_generated: false,
    ai_verified: false,
  }));

  const { error: cardsError } = await client.from('cards').insert(cardsToInsert);
  if (cardsError) throw cardsError;

  return deck as Deck;
}
