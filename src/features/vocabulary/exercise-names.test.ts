import { RUN_FORMATS } from '../contrarreloj/formats';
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

  it('names every Contrarreloj format', () => {
    expect(Object.values(RUN_FORMATS).filter((format) => exerciseNameKey(format.exerciseType) === null)).toEqual([]);
  });

  it('has no name for an exercise type it does not know', () => {
    expect(exerciseNameKey('from-the-future')).toBeNull();
  });
});
