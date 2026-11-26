import type { StoredWord } from '@/data/word-repository';

import { pickGame } from './plan-round';
import { GAMES } from './registry';
import { testItem, testWord } from './test-words';

// Importing the registry loads every board, and Jest has no audio module.
jest.mock('expo-audio', () => ({ useAudioPlayer: jest.fn(), useAudioPlayerStatus: jest.fn() }));

describe('the game registry', () => {
  const plain = testWord('jacket');
  const withExample = { ...plain, example: 'She wears a jacket.', exampleTranslation: 'Ella lleva una chaqueta.' };
  const gameFor = (word: StoredWord, kind: 'new' | 'review', retry = false, graduated = false) =>
    pickGame(GAMES, testItem(word.id, kind, retry), word, { graduated, lastAnswer: null }).exerciseType;

  it('shows new words and retries through Elige el significado', () => {
    expect(gameFor(plain, 'new')).toBe('choose-meaning');
    expect(gameFor(withExample, 'review', true)).toBe('choose-meaning');
  });

  it('reviews a word through Completa la frase when its example holds the word, and through Word Match otherwise', () => {
    expect(gameFor(withExample, 'review')).toBe('complete-sentence');
    expect(gameFor(plain, 'review')).toBe('word-match');
    expect(gameFor({ ...withExample, example: 'She wore a coat.' }, 'review')).toBe('word-match');
  });

  it('gives every game a distinct exercise type, because it is stored on every event', () => {
    const types = GAMES.map((game) => game.exerciseType);
    expect(new Set(types).size).toBe(types.length);
  });

  it('has a graduated word typed on review, never on a retry', () => {
    expect(gameFor(withExample, 'review', false, true)).toBe('type-word');
    expect(gameFor(plain, 'review', true, true)).toBe('choose-meaning');
  });

  it('lets only typing, where the word is produced from memory, earn Easy', () => {
    const production = GAMES.filter((game) => game.recallKind === 'production').map((game) => game.exerciseType);
    expect(production).toEqual(['type-word']);
  });
});
