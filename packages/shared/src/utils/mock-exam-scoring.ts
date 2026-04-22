import type { FacultyScoring } from '../constants/faculties';
import type { MockExamChoice } from '../types/mock-exam';

/**
 * Calcule le score d'une question selon la règle MCC de la fac.
 * Retourne un nombre entre 0 et 1 (ratio, pas un booléen).
 */
export function scoreQuestion(
  selectedLetters: string[],
  choices: MockExamChoice[],
  scoring: FacultyScoring,
): number {
  const selectedSet = new Set(selectedLetters.map((l) => l.toUpperCase()));
  const correctSet = new Set(choices.filter((c) => c.correct).map((c) => c.letter));
  const wrongSet = new Set(choices.filter((c) => !c.correct).map((c) => c.letter));

  const correctPicked = [...selectedSet].filter((l) => correctSet.has(l as MockExamChoice['letter'])).length;
  const wrongPicked = [...selectedSet].filter((l) => wrongSet.has(l as MockExamChoice['letter'])).length;
  const correctMissed = [...correctSet].filter((l) => !selectedSet.has(l)).length;

  const totalCorrect = correctSet.size;

  switch (scoring) {
    case 'all-or-nothing': {
      // Juste seulement si toutes les bonnes sont cochées ET aucune mauvaise
      return correctPicked === totalCorrect && wrongPicked === 0 ? 1 : 0;
    }
    case 'partial-no-penalty': {
      // Chaque bonne coche = 1 point, rien pour les mauvaises
      if (totalCorrect === 0) return 0;
      return correctPicked / totalCorrect;
    }
    case 'partial-with-penalty': {
      // Chaque bonne = +1, chaque mauvaise = -0.5, min 0
      if (totalCorrect === 0) return 0;
      const rawScore = correctPicked - 0.5 * wrongPicked;
      return Math.max(0, Math.min(1, rawScore / totalCorrect));
    }
    default: {
      // Fallback : all-or-nothing
      return correctPicked === totalCorrect && wrongPicked === 0 && correctMissed === 0 ? 1 : 0;
    }
  }
}

/**
 * Score global + par matière pour une tentative complète.
 */
export function scoreExam(
  answers: { question_id: string; selected_letters: string[] }[],
  questions: { id: string; choices: MockExamChoice[]; subject: string | null }[],
  scoring: FacultyScoring,
): {
  score: number;
  scorePerSubject: Record<string, number>;
  perQuestion: { question_id: string; is_correct: boolean; ratio: number }[];
} {
  const byQuestion = new Map(questions.map((q) => [q.id, q]));
  const subjectTotals = new Map<string, { sum: number; count: number }>();
  const perQuestion: { question_id: string; is_correct: boolean; ratio: number }[] = [];

  let totalSum = 0;

  for (const q of questions) {
    const ans = answers.find((a) => a.question_id === q.id);
    const selected = ans?.selected_letters ?? [];
    const ratio = scoreQuestion(selected, q.choices, scoring);
    totalSum += ratio;

    perQuestion.push({
      question_id: q.id,
      is_correct: ratio >= 1,
      ratio,
    });

    const subj = q.subject ?? 'Autre';
    const acc = subjectTotals.get(subj) ?? { sum: 0, count: 0 };
    acc.sum += ratio;
    acc.count += 1;
    subjectTotals.set(subj, acc);
  }

  const scorePerSubject: Record<string, number> = {};
  for (const [subj, { sum, count }] of subjectTotals) {
    scorePerSubject[subj] = count > 0 ? sum / count : 0;
  }

  // Question manquante comptée : on se base sur le nombre total de questions
  const totalQuestions = byQuestion.size;
  const score = totalQuestions > 0 ? totalSum / totalQuestions : 0;

  return { score, scorePerSubject, perQuestion };
}
