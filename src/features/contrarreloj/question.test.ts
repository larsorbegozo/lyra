import type { StoredWord } from '@/data/word-repository';

import { chooseQuestion, yesNoQuestion } from './question';

const word = (id: string): StoredWord => ({
  id,
  term: `term-${id}`,
  translations: [`meaning-${id}`],
  partOfSpeech: 'noun',
  citationForm: null,
  hint: null,
  definition: null,
  example: null,
  exampleTranslation: null,
  audio: null,
  exampleAudio: null,
  exampleSlowAudio: null,
  soundsLike: [],
  packId: 'de:fr',
  chapterId: null,
});

const words = Array.from({ length: 12 }, (_, i) => word(`w${i}`));
const questions = (seed: string, count: number) =>
  Array.from({ length: count }, (_, index) => yesNoQuestion(seed, words, words, index));

describe('yesNoQuestion', () => {
  it('asks every word once before asking any again', () => {
    const asked = questions('seed', 24).map((question) => question.word.id);
    expect(new Set(asked.slice(0, 12)).size).toBe(12);
    expect(new Set(asked.slice(12)).size).toBe(12);
  });

  it('says truthfully whether the translation shown is the word’s own', () => {
    const all = questions('seed', 48);
    for (const { word: asked, translation, isRight } of all) {
      expect(translation === asked.translations[0]).toBe(isRight);
    }
    expect(all.some((question) => question.isRight)).toBe(true);
    expect(all.some((question) => !question.isRight)).toBe(true);
  });

  it('gives the same run for the same seed', () => {
    expect(questions('seed', 20)).toEqual(questions('seed', 20));
  });

  it('shows the right translation when there is no other word to take a wrong one from', () => {
    for (let index = 0; index < 8; index += 1) {
      expect(yesNoQuestion('seed', [word('only')], [word('only')], index).isRight).toBe(true);
    }
  });
});

describe('chooseQuestion', () => {
  it('offers the word’s own translation among four, the same ones for the same seed', () => {
    const question = chooseQuestion('seed', words, words, 3);
    expect(question.options).toHaveLength(4);
    expect(question.options.find((option) => option.wordId === question.word.id)?.text).toBe(
      question.word.translations[0],
    );
    expect(chooseQuestion('seed', words, words, 3)).toEqual(question);
  });
});
