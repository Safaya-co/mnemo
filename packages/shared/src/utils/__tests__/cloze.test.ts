import { describe, it, expect } from 'vitest';
import { clozeToQuestion, clozeToAnswer, extractClozeAnswers, isClozeText } from '../cloze';

describe('clozeToQuestion', () => {
  it('remplace un marqueur cloze par [...]', () => {
    expect(clozeToQuestion("L'IA est un outil d'{{c1::aide à la décision}}."))
      .toBe("L'IA est un outil d'[...].");
  });

  it('remplace plusieurs marqueurs cloze', () => {
    expect(clozeToQuestion('Le {{c1::cœur}} est un organe {{c2::musculaire}} creux.'))
      .toBe('Le [...] est un organe [...] creux.');
  });

  it('gère les marqueurs avec indice', () => {
    expect(clozeToQuestion('Le {{c1::cœur::organe vital}} pompe le sang.'))
      .toBe('Le [...] pompe le sang.');
  });

  it('retourne le texte inchangé sans marqueur cloze', () => {
    expect(clozeToQuestion('Pas de cloze ici'))
      .toBe('Pas de cloze ici');
  });
});

describe('clozeToAnswer', () => {
  it('met en évidence la réponse avec **', () => {
    expect(clozeToAnswer("L'IA est un outil d'{{c1::aide à la décision}}."))
      .toBe("L'IA est un outil d'**aide à la décision**.");
  });

  it('gère plusieurs réponses', () => {
    expect(clozeToAnswer('Le {{c1::cœur}} est un organe {{c2::musculaire}} creux.'))
      .toBe('Le **cœur** est un organe **musculaire** creux.');
  });

  it('ignore les indices dans le résultat', () => {
    expect(clozeToAnswer('Le {{c1::cœur::organe vital}} pompe le sang.'))
      .toBe('Le **cœur** pompe le sang.');
  });
});

describe('extractClozeAnswers', () => {
  it('extrait une seule réponse', () => {
    expect(extractClozeAnswers("L'IA est un outil d'{{c1::aide à la décision}}."))
      .toEqual(['aide à la décision']);
  });

  it('extrait plusieurs réponses', () => {
    expect(extractClozeAnswers('Le {{c1::cœur}} est un organe {{c2::musculaire}} creux.'))
      .toEqual(['cœur', 'musculaire']);
  });

  it('retourne un tableau vide sans cloze', () => {
    expect(extractClozeAnswers('Pas de cloze'))
      .toEqual([]);
  });
});

describe('isClozeText', () => {
  it('détecte un texte cloze', () => {
    expect(isClozeText('Le {{c1::cœur}} pompe le sang.')).toBe(true);
  });

  it('retourne false pour du texte normal', () => {
    expect(isClozeText('Le cœur pompe le sang.')).toBe(false);
  });

  it('retourne false pour des accolades incomplètes', () => {
    expect(isClozeText('Le {c1::cœur} pompe le sang.')).toBe(false);
  });
});
