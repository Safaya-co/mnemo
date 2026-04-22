import { describe, it, expect } from 'vitest';
import { scoreQuestion, scoreExam } from '../mock-exam-scoring';
import type { MockExamChoice } from '../../types/mock-exam';

const choices = (letters: string): MockExamChoice[] =>
  (['A', 'B', 'C', 'D', 'E'] as const).map((l) => ({
    letter: l,
    text: `item ${l}`,
    correct: letters.includes(l),
  }));

describe('scoreQuestion — all-or-nothing', () => {
  const c = choices('AC'); // réponses correctes : A, C

  it('1 pt si toutes bonnes cochées et aucune mauvaise', () => {
    expect(scoreQuestion(['A', 'C'], c, 'all-or-nothing')).toBe(1);
  });

  it('0 pt si une bonne manque', () => {
    expect(scoreQuestion(['A'], c, 'all-or-nothing')).toBe(0);
  });

  it('0 pt si une mauvaise est cochée en plus', () => {
    expect(scoreQuestion(['A', 'C', 'B'], c, 'all-or-nothing')).toBe(0);
  });

  it('0 pt si aucune réponse', () => {
    expect(scoreQuestion([], c, 'all-or-nothing')).toBe(0);
  });
});

describe('scoreQuestion — partial-no-penalty', () => {
  const c = choices('ACD'); // 3 bonnes

  it('score proportionnel aux bonnes cochées', () => {
    expect(scoreQuestion(['A'], c, 'partial-no-penalty')).toBeCloseTo(1 / 3);
    expect(scoreQuestion(['A', 'C'], c, 'partial-no-penalty')).toBeCloseTo(2 / 3);
    expect(scoreQuestion(['A', 'C', 'D'], c, 'partial-no-penalty')).toBe(1);
  });

  it('pas de malus si mauvaises cochées (juste pas de points)', () => {
    expect(scoreQuestion(['A', 'B'], c, 'partial-no-penalty')).toBeCloseTo(1 / 3);
  });
});

describe('scoreQuestion — partial-with-penalty', () => {
  const c = choices('ACD'); // 3 bonnes

  it('score proportionnel avec malus des mauvaises', () => {
    // 2 bonnes - 0.5×1 mauvaise = 1.5 / 3
    expect(scoreQuestion(['A', 'C', 'B'], c, 'partial-with-penalty')).toBeCloseTo(1.5 / 3);
  });

  it('jamais en dessous de 0', () => {
    // 0 bonnes - 0.5×2 mauvaises = -1 → clampé à 0
    expect(scoreQuestion(['B', 'E'], c, 'partial-with-penalty')).toBe(0);
  });

  it('jamais au-dessus de 1', () => {
    expect(scoreQuestion(['A', 'C', 'D'], c, 'partial-with-penalty')).toBe(1);
  });
});

describe('scoreExam — global + par matière', () => {
  const questions = [
    { id: 'q1', choices: choices('A'), subject: 'Anatomie' },
    { id: 'q2', choices: choices('BC'), subject: 'Anatomie' },
    { id: 'q3', choices: choices('D'), subject: 'Biochimie' },
  ];

  it('score global = moyenne des ratios par question', () => {
    const answers = [
      { question_id: 'q1', selected_letters: ['A'] },      // 1
      { question_id: 'q2', selected_letters: ['B'] },      // 0 (all-or-nothing)
      { question_id: 'q3', selected_letters: ['D'] },      // 1
    ];
    const { score } = scoreExam(answers, questions, 'all-or-nothing');
    expect(score).toBeCloseTo(2 / 3);
  });

  it('scorePerSubject agrège par matière', () => {
    const answers = [
      { question_id: 'q1', selected_letters: ['A'] },      // Anatomie: 1
      { question_id: 'q2', selected_letters: [] },          // Anatomie: 0
      { question_id: 'q3', selected_letters: ['D'] },      // Biochimie: 1
    ];
    const { scorePerSubject } = scoreExam(answers, questions, 'all-or-nothing');
    expect(scorePerSubject['Anatomie']).toBeCloseTo(0.5);
    expect(scorePerSubject['Biochimie']).toBe(1);
  });

  it('questions non répondues comptent comme 0', () => {
    const answers = [{ question_id: 'q1', selected_letters: ['A'] }]; // q2, q3 absents
    const { score } = scoreExam(answers, questions, 'all-or-nothing');
    expect(score).toBeCloseTo(1 / 3);
  });
});
