import type { StoredWord } from '@/data/word-repository';

import { pickGame } from './plan-round';
import { GAMES } from './registry';
import { testItem, testWord } from './test-words';

// Importing the registry loads every board, and Jest has no audio module.
jest.mock('expo-audio', () => ({ useAudioPlayer: jest.fn(), useAudioPlayerStatus: jest.fn() }));

describe('the game registry', () => {
  const plain = testWord('jacket');
  const withExample = { ...plain, example: 'She wears a jacket.', exampleTranslation: 'Ella lleva una chaqueta.' };
  const gameFor = (word: StoredWord, kind: 'new' | 'review', retry = false) =>
    pickGame(GAMES, testItem(word.id, kind, retry), word, false).exerciseType;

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

  it('keeps recognition games from ever earning Easy', () => {
    expect(GAMES.every((game) => game.recallKind === 'recognition')).toBe(true);
  });
});
