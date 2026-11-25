import { GAMES } from '../games/registry';
import { exerciseNameKey } from './exercise-names';

// Importing the registry loads every board, and Jest has no audio module.
jest.mock('expo-audio', () => ({ useAudioPlayer: jest.fn(), useAudioPlayerStatus: jest.fn() }));

describe('exerciseNameKey', () => {
  it('names every game in the registry, so a word history never shows a raw id', () => {
    expect(
      GAMES.filter((game) => exerciseNameKey(game.exerciseType) === null).map((game) => game.exerciseType),
    ).toEqual([]);
  });

  it('has no name for an exercise type it does not know', () => {
    expect(exerciseNameKey('from-the-future')).toBeNull();
  });
});
