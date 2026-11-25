import { pickGame } from './plan-round';
import { GAMES } from './registry';
import { testItem, testWord } from './test-words';

// Importing the registry loads every board, and Jest has no audio module.
jest.mock('expo-audio', () => ({ useAudioPlayer: jest.fn(), useAudioPlayerStatus: jest.fn() }));

describe('the game registry', () => {
  const word = testWord('jacket');
  const gameFor = (kind: 'new' | 'review', retry = false) =>
    pickGame(GAMES, testItem('jacket', kind, retry), word).exerciseType;

  it('shows new words and retries through the easier game, and reviews through Word Match', () => {
    expect(gameFor('new')).toBe('choose-meaning');
    expect(gameFor('review', true)).toBe('choose-meaning');
    expect(gameFor('review')).toBe('word-match');
  });

  it('gives every game a distinct exercise type, because it is stored on every event', () => {
    const types = GAMES.map((game) => game.exerciseType);
    expect(new Set(types).size).toBe(types.length);
  });

  it('keeps recognition games from ever earning Easy', () => {
    expect(GAMES.every((game) => game.recallKind === 'recognition')).toBe(true);
  });
});
