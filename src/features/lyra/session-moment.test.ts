import { sessionMoment } from './session-moment';

describe('sessionMoment', () => {
  it('puts a key before how the answers went', () => {
    expect(sessionMoment({ total: 10, correct: 2 }, 1)).toBe('key');
  });

  it('tells a flawless session from a tough one', () => {
    expect(sessionMoment({ total: 10, correct: 10 }, 0)).toBe('flawless');
    expect(sessionMoment({ total: 10, correct: 6 }, 0)).toBe('done');
    expect(sessionMoment({ total: 10, correct: 5 }, 0)).toBe('tough');
  });

  it('judges nothing from one or two words', () => {
    expect(sessionMoment({ total: 2, correct: 2 }, 0)).toBe('done');
    expect(sessionMoment({ total: 2, correct: 0 }, 0)).toBe('done');
  });
});
