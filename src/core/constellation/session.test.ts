import type { StarLevel } from './constellation';
import { brightestChapter, sessionGains } from './session';
import type { ChapterSky } from './session';

/** The state whose star, with no review due, has this level. */
const STATE_AT = { 0: 'new', 1: 'learning', 2: 'familiar', 3: 'mastered' } as const satisfies Record<StarLevel, string>;

/** A chapter's sky from each star's level, with no review due. */
const sky = (levels: Record<string, StarLevel>): ChapterSky => ({
  stars: Object.entries(levels).map(([id, level]) => ({ id, state: STATE_AT[level], due: false })),
});

describe('brightestChapter', () => {
  const before = [sky({ a: 0, b: 0 }), sky({ c: 1, d: 1 })];
  const after = [sky({ a: 1, b: 0 }), sky({ c: 2, d: 2 })];

  it('picks the chapter the session brightened the most', () => {
    expect(brightestChapter(before, after, ['a', 'c', 'd'], 0)).toBe(1);
  });

  it('keeps the current chapter on a tie, or when nothing brightened', () => {
    expect(brightestChapter(before, after, ['a', 'c'], 1)).toBe(1);
    expect(brightestChapter(before, after, ['a', 'c'], 0)).toBe(0);
    expect(brightestChapter(before, before, ['a', 'c'], 1)).toBe(1);
  });

  it('counts every star of a chapter that had no sky yet', () => {
    expect(brightestChapter([sky({ a: 1 }), undefined], [sky({ a: 1 }), sky({ b: 1 })], ['a', 'b'], 0)).toBe(1);
  });
});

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
