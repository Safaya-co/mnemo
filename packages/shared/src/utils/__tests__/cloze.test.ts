import { describe, it, expect } from 'vitest';
import {
  clozeToQuestion,
  clozeToQuestionHtml,
  clozeToAnswer,
  extractClozeAnswers,
  isClozeText,
} from '../cloze';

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

describe('clozeToQuestionHtml', () => {
  it('remplace un marqueur cloze par un span blank surligné', () => {
    const html = clozeToQuestionHtml('Le {{c1::cœur}} pompe.');
    expect(html).toContain('Le ');
    expect(html).toContain('pompe.');
    expect(html).toContain('cloze-blank');
    expect(html).toContain('&nbsp;');
    expect(html).not.toContain('{{c1::');
    expect(html).not.toContain('cœur');
  });

  it('gère plusieurs marqueurs cloze', () => {
    const html = clozeToQuestionHtml('Le {{c1::cœur}} est un organe {{c2::musculaire}}.');
    const blanks = html.match(/cloze-blank/g) ?? [];
    expect(blanks.length).toBe(2);
  });

  it('échappe les caractères HTML dans le texte hors-cloze', () => {
    const html = clozeToQuestionHtml('<script>alert(1)</script> {{c1::mot}}');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
  });

  it('retourne le texte échappé sans span si pas de cloze', () => {
    expect(clozeToQuestionHtml('Pas de cloze'))
      .toBe('Pas de cloze');
    expect(clozeToQuestionHtml('<b>hello</b>'))
      .toBe('&lt;b&gt;hello&lt;/b&gt;');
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

  it('est idempotent sur appels successifs (pas de state partagé via lastIndex)', () => {
    const text = 'Le {{c1::cœur}} pompe le sang.';
    // Si CLOZE_TEST_REGEX avait le flag `g`, le 2e appel renverrait false
    // car lastIndex serait toujours positionné après le match.
    expect(isClozeText(text)).toBe(true);
    expect(isClozeText(text)).toBe(true);
    expect(isClozeText(text)).toBe(true);
  });
});
