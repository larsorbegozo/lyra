import { sessionGains } from './session';

describe('sessionGains', () => {
  const before = new Map([
    ['a', 'learning'],
    ['b', 'familiar'],
    ['c', 'mastered'],
  ] as const);

  it('counts words met for the first time and known words that reached a higher state', () => {
    const after = new Map([
      ['a', 'familiar'],
      ['b', 'familiar'],
      ['c', 'mastered'],
      ['n1', 'learning'],
      ['n2', 'learning'],
    ] as const);
    expect(sessionGains(before, after, ['a', 'b', 'c', 'n1', 'n2'])).toEqual({ newWords: 2, movedUp: 1 });
  });

  it('counts a word that fell back as neither', () => {
    expect(sessionGains(before, new Map([['b', 'learning']] as const), ['b'])).toEqual({ newWords: 0, movedUp: 0 });
  });

  it('counts only the words answered in the session', () => {
    expect(sessionGains(before, new Map([['a', 'mastered']] as const), [])).toEqual({ newWords: 0, movedUp: 0 });
  });
});
