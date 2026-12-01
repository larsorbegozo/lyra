import { revealSteps, sessionGains, sessionReveal } from './reveal';
import { starLevel } from './constellation';
import type { StarLevel, StarLook } from './constellation';
import type { ChapterSky } from './reveal';

/** The state whose star, with no review due, has this level. */
const STATE_AT = { 0: 'new', 1: 'learning', 2: 'familiar', 3: 'mastered' } as const satisfies Record<StarLevel, string>;

/** A chapter's sky from each star's level, with no review due. */
const sky = (levels: Record<string, StarLevel>, lines: [string, string][] = []): ChapterSky => ({
  stars: Object.entries(levels).map(([id, level]) => ({ id, state: STATE_AT[level], due: false })),
  lines,
});

const levelOf = ({ state, due }: StarLook) => starLevel(state, due);

describe('revealSteps', () => {
  it('lists the stars the session brightened, in the order the words were first answered', () => {
    const before = sky({ a: 0, b: 1, c: 2, d: 0 });
    const after = sky({ a: 1, b: 2, c: 3, d: 0 });
    expect(revealSteps(before, after, ['c', 'a', 'b']).map(({ id, from, to }) => [id, levelOf(from), levelOf(to)])).toEqual([
      ['c', 2, 3],
      ['a', 0, 1],
      ['b', 1, 2],
    ]);
  });

  it('skips stars that did not get brighter, were not answered, or are not in the chapter', () => {
    const before = sky({ a: 2, b: 1, c: 0 });
    const after = sky({ a: 1, b: 1, c: 1 });
    expect(revealSteps(before, after, ['a', 'b', 'elsewhere'])).toEqual([]);
  });

  it('draws the lines of a small constellation the session completed with the last of its stars to light', () => {
    const before = sky({ a: 1, b: 0, c: 0, d: 0 }, []);
    const after = sky({ a: 1, b: 1, c: 1, d: 0 }, [['a', 'b'], ['b', 'c']]);
    expect(revealSteps(before, after, ['c', 'b']).map((step) => [step.id, step.lines])).toEqual([
      ['c', []],
      ['b', [['a', 'b'], ['b', 'c']]],
    ]);
  });

  it('does not redraw a line that was already there, and keeps two small constellations apart', () => {
    const before = sky({ a: 1, b: 1, c: 0, d: 0, e: 0 }, [['a', 'b']]);
    const after = sky({ a: 2, b: 1, c: 1, d: 1, e: 1 }, [['a', 'b'], ['c', 'd'], ['d', 'e']]);
    expect(revealSteps(before, after, ['a', 'c', 'e', 'd']).map((step) => [step.id, step.lines])).toEqual([
      ['a', []],
      ['c', []],
      ['e', []],
      ['d', [['c', 'd'], ['d', 'e']]],
    ]);
  });

  it('starts every star at level 0 when the chapter had no sky before', () => {
    expect(revealSteps(undefined, sky({ a: 1 }), ['a'])).toEqual([
      { id: 'a', from: { state: 'new', due: false }, to: { state: 'learning', due: false }, lines: [] },
    ]);
  });

  it('reveals a star whose word moved up a state at the same brightness, so its new color fades in', () => {
    // A word that became Familiar but is already due again draws at Aprendiendo's size, in Familiar's color.
    const before = sky({ a: 1 });
    const after: ChapterSky = { stars: [{ id: 'a', state: 'familiar', due: true }], lines: [] };
    expect(revealSteps(before, after, ['a'])).toEqual([
      { id: 'a', from: { state: 'learning', due: false }, to: { state: 'familiar', due: true }, lines: [] },
    ]);
  });

  it('does not reveal a star that kept its brightness and its state', () => {
    const before: ChapterSky = { stars: [{ id: 'a', state: 'familiar', due: true }], lines: [] };
    expect(revealSteps(before, before, ['a'])).toEqual([]);
  });
});

describe('sessionReveal', () => {
  const before = [sky({ a: 0, b: 0 }), sky({ c: 0, d: 0 })];

  it('shows the chapter the session brightened the most', () => {
    const after = [sky({ a: 1, b: 0 }), sky({ c: 1, d: 1 })];
    expect(sessionReveal(before, after, ['a', 'c', 'd'], 0).chapter).toBe(1);
  });

  it('prefers the chapter being worked on when two are tied', () => {
    const after = [sky({ a: 1, b: 0 }), sky({ c: 1, d: 0 })];
    expect(sessionReveal(before, after, ['a', 'c'], 1).chapter).toBe(1);
    expect(sessionReveal(before, after, ['a', 'c'], 0).chapter).toBe(0);
  });

  it('shows the chapter being worked on, with nothing to reveal, when no star got brighter', () => {
    expect(sessionReveal(before, before, ['a', 'c'], 1)).toEqual({ chapter: 1, steps: [] });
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
