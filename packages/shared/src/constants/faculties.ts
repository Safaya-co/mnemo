/**
 * Liste des facultés PASS / LAS françaises cibles MVP.
 * Le champ `scoring` encode la règle MCC utilisée aux examens.
 *
 * Types de scoring :
 * - "all-or-nothing" : juste seulement si toutes les bonnes coches sont présentes ET aucune mauvaise (0 ou 1 point)
 * - "partial-no-penalty" : 1 point par bonne coche, pas de malus
 * - "partial-with-penalty" : 1 point par bonne coche, -0.5 par mauvaise (min 0)
 */
export type FacultyScoring = 'all-or-nothing' | 'partial-no-penalty' | 'partial-with-penalty';

export type Faculty = {
  id: string;
  name: string;
  city: string;
  scoring: FacultyScoring;
};

export const FACULTIES: readonly Faculty[] = [
  { id: 'paris-cite',          name: 'Université Paris Cité',            city: 'Paris',      scoring: 'all-or-nothing' },
  { id: 'sorbonne-universite', name: 'Sorbonne Université',              city: 'Paris',      scoring: 'all-or-nothing' },
  { id: 'upec',                name: 'Université Paris-Est Créteil',     city: 'Créteil',    scoring: 'partial-with-penalty' },
  { id: 'uvsq',                name: 'Université Versailles Saint-Quentin', city: 'Versailles', scoring: 'partial-no-penalty' },
  { id: 'paris-saclay',        name: 'Université Paris-Saclay',          city: 'Orsay',      scoring: 'all-or-nothing' },
  { id: 'lyon-1',              name: 'Université Claude Bernard Lyon 1', city: 'Lyon',       scoring: 'all-or-nothing' },
  { id: 'lille',               name: 'Université de Lille',              city: 'Lille',      scoring: 'partial-with-penalty' },
  { id: 'aix-marseille',       name: 'Aix-Marseille Université',         city: 'Marseille',  scoring: 'all-or-nothing' },
  { id: 'toulouse-3',          name: 'Université Toulouse III',          city: 'Toulouse',   scoring: 'partial-no-penalty' },
  { id: 'bordeaux',            name: 'Université de Bordeaux',           city: 'Bordeaux',   scoring: 'all-or-nothing' },
  { id: 'montpellier',         name: 'Université de Montpellier',        city: 'Montpellier', scoring: 'partial-no-penalty' },
  { id: 'strasbourg',          name: 'Université de Strasbourg',         city: 'Strasbourg', scoring: 'all-or-nothing' },
  { id: 'nantes',              name: 'Nantes Université',                city: 'Nantes',     scoring: 'partial-no-penalty' },
  { id: 'rennes-1',            name: 'Université de Rennes',             city: 'Rennes',     scoring: 'all-or-nothing' },
  { id: 'grenoble-alpes',      name: 'Université Grenoble Alpes',        city: 'Grenoble',   scoring: 'partial-with-penalty' },
  { id: 'nice',                name: "Université Côte d'Azur",           city: 'Nice',       scoring: 'all-or-nothing' },
  { id: 'tours',               name: 'Université de Tours',              city: 'Tours',      scoring: 'partial-no-penalty' },
  { id: 'poitiers',            name: 'Université de Poitiers',           city: 'Poitiers',   scoring: 'all-or-nothing' },
  { id: 'other',               name: 'Autre / non listée',               city: '',           scoring: 'all-or-nothing' },
] as const;

export function getFacultyById(id: string | null | undefined): Faculty | null {
  if (!id) return null;
  return FACULTIES.find((f) => f.id === id) ?? null;
}
