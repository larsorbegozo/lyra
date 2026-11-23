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
    expect(rateResult(result({ correct: false }))).toBe('again');
    expect(rateResult(result({ correct: false, recallKind: 'production', hintsUsed: 2 }))).toBe('again');
  });

  it('rates a correct answer with any hint hard', () => {
    expect(rateResult(result({ hintsUsed: 1 }))).toBe('hard');
    expect(rateResult(result({ hintsUsed: 3, recallKind: 'production' }))).toBe('hard');
  });

  it('caps unaided recognition at good', () => {
    expect(rateResult(result({ recallKind: 'recognition' }))).toBe('good');
  });

  it('gives easy only to unaided production', () => {
    expect(rateResult(result({ recallKind: 'production' }))).toBe('easy');
  });

  it('does not depend on the exercise type', () => {
    expect(rateResult(result({ exerciseType: 'a' }))).toBe(rateResult(result({ exerciseType: 'b' })));
  });
});
