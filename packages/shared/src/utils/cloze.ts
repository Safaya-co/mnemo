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

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const BLANK_HTML =
  '<span class="cloze-blank" aria-label="mot à deviner">&nbsp;</span>';

/**
 * Retourne le HTML du recto avec les trous cloze rendus en blanc surligné jaune.
 * Le texte hors-cloze est échappé pour prévenir toute injection HTML.
 * À utiliser via `dangerouslySetInnerHTML`.
 *
 * @example
 * clozeToQuestionHtml("Le {{c1::cœur}} pompe.")
 * // → 'Le <span class="…">&nbsp;</span> pompe.'
 */
export function clozeToQuestionHtml(text: string): string {
  let out = '';
  let lastIdx = 0;
  const regex = new RegExp(CLOZE_REGEX.source, 'g');
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    out += escapeHtml(text.slice(lastIdx, match.index));
    out += BLANK_HTML;
    lastIdx = match.index + match[0].length;
  }
  out += escapeHtml(text.slice(lastIdx));
  return out;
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
 * Utilise un regex non-global pour éviter les problèmes de `lastIndex` partagé
 * entre appels (cause de mismatches SSR/client React).
 */
const CLOZE_TEST_REGEX = /\{\{c\d+::([^}]*?)(?:::[^}]*)?\}\}/;
export function isClozeText(text: string): boolean {
  return CLOZE_TEST_REGEX.test(text);
}
