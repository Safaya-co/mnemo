/**
 * Utilitaires pour le rendu des cartes cloze.
 *
 * Format cloze Anki : {{c1::texte_caché}} ou {{c1::texte_caché::indice}}
 */

const CLOZE_REGEX = /\{\{c\d+::([^}]*?)(?:::[^}]*)?\}\}/g;

/**
 * Remplace les marqueurs cloze par un trou `[...]` pour l'affichage du recto.
 *
 * @example
 * clozeToQuestion("L'IA est un outil d'{{c1::aide à la décision}}.")
 * // → "L'IA est un outil d'[...] ."
 */
export function clozeToQuestion(text: string): string {
  return text.replace(CLOZE_REGEX, '[...]');
}

/**
 * Remplace les marqueurs cloze par le texte caché mis en évidence pour le verso.
 * Retourne le texte complet avec les réponses entourées de marqueurs.
 *
 * @example
 * clozeToAnswer("L'IA est un outil d'{{c1::aide à la décision}}.")
 * // → "L'IA est un outil d'**aide à la décision**."
 */
export function clozeToAnswer(text: string): string {
  return text.replace(CLOZE_REGEX, '**$1**');
}

/**
 * Extrait les réponses cachées d'un texte cloze.
 *
 * @example
 * extractClozeAnswers("Le {{c1::cœur}} est un organe {{c2::musculaire}}.")
 * // → ["cœur", "musculaire"]
 */
export function extractClozeAnswers(text: string): string[] {
  const answers: string[] = [];
  let match: RegExpExecArray | null;
  const regex = new RegExp(CLOZE_REGEX.source, 'g');
  while ((match = regex.exec(text)) !== null) {
    if (match[1] !== undefined) {
      answers.push(match[1]);
    }
  }
  return answers;
}

/**
 * Vérifie si un texte contient des marqueurs cloze.
 */
export function isClozeText(text: string): boolean {
  return CLOZE_REGEX.test(text);
}
