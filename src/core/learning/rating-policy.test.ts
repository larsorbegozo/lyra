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

  it('gives a placement answer no rating, right or wrong, whatever the exercise', () => {
    expect(rateResult(result({}), 'placement')).toBeNull();
    expect(rateResult(result({ correct: false }), 'placement')).toBeNull();
    expect(rateResult(result({ recallKind: 'production', hintsUsed: 1 }), 'placement')).toBeNull();
  });

  it('does not depend on the exercise type', () => {
    expect(rateResult(result({ exerciseType: 'a' }), 'study')).toBe(rateResult(result({ exerciseType: 'b' }), 'study'));
  });
});
