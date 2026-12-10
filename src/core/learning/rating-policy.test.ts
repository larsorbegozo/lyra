import { rateResult } from './rating-policy';
import type { GameResult } from './types';

function result(overrides: Partial<GameResult>): GameResult {
  return {
    wordId: 'w1',
    exerciseType: 'any-game',
    recallKind: 'recognition',
    correct: true,
    hintsUsed: 0,
    responseTimeMs: 1500,
    ...overrides,
  };
}

describe('rateResult', () => {
  it('rates a wrong answer again, whatever the exercise or hints', () => {
    expect(rateResult(result({ correct: false }), 'study')).toBe('again');
    expect(rateResult(result({ correct: false, recallKind: 'production', hintsUsed: 2 }), 'study')).toBe('again');
  });

  it('rates a correct answer with any hint hard', () => {
    expect(rateResult(result({ hintsUsed: 1 }), 'study')).toBe('hard');
    expect(rateResult(result({ hintsUsed: 3, recallKind: 'production' }), 'study')).toBe('hard');
  });

  it('caps unaided recognition at good', () => {
    expect(rateResult(result({ recallKind: 'recognition' }), 'study')).toBe('good');
  });

  it('gives easy only to unaided production', () => {
    expect(rateResult(result({ recallKind: 'production' }), 'study')).toBe('easy');
  });

  describe("a new word's last round, rated with its earlier rounds known", () => {
    const typed = result({ recallKind: 'production' });

    it('is good when every earlier round was clean, never easy', () => {
      expect(rateResult(typed, 'study', 'clean')).toBe('good');
    });

    it('is hard when an earlier round was wrong or used a hint', () => {
      expect(rateResult(typed, 'study', 'rough')).toBe('hard');
    });

    it('is hard with a hint in the round itself, and again when wrong, whatever came before', () => {
      expect(rateResult({ ...typed, hintsUsed: 1 }, 'study', 'clean')).toBe('hard');
      expect(rateResult({ ...typed, correct: false }, 'study', 'clean')).toBe('again');
      expect(rateResult({ ...typed, correct: false }, 'study', 'rough')).toBe('again');
    });
  });

  it('gives a placement answer no rating, right or wrong, whatever the exercise', () => {
    expect(rateResult(result({}), 'unrated')).toBeNull();
    expect(rateResult(result({ correct: false }), 'unrated')).toBeNull();
    expect(rateResult(result({ recallKind: 'production', hintsUsed: 1 }), 'unrated')).toBeNull();
  });

  it('does not depend on the exercise type', () => {
    expect(rateResult(result({ exerciseType: 'a' }), 'study')).toBe(rateResult(result({ exerciseType: 'b' }), 'study'));
  });
});
