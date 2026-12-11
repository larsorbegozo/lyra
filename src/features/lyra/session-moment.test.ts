import { sessionMoment } from './session-moment';

describe('sessionMoment', () => {
  it('tells a flawless session from a tough one', () => {
    expect(sessionMoment({ total: 10, correct: 10 })).toBe('flawless');
    expect(sessionMoment({ total: 10, correct: 6 })).toBe('done');
    expect(sessionMoment({ total: 10, correct: 5 })).toBe('tough');
  });

  it('judges nothing from one or two words', () => {
    expect(sessionMoment({ total: 2, correct: 2 })).toBe('done');
    expect(sessionMoment({ total: 2, correct: 0 })).toBe('done');
  });
});
