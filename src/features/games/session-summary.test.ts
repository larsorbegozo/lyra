import type { WordState } from '@/core/learning';
import type { StoredWord } from '@/data/word-repository';
import type { PartsSky } from '@/features/constellation/parts-sky';

import { focusOnWord, summarizeSession } from './session-summary';

const word = (id: string): StoredWord => ({
  id,
  term: id,
  translations: ['x'],
  hint: null,
  definition: null,
  example: null,
  exampleTranslation: null,
  audio: null,
  exampleAudio: null,
  exampleSlowAudio: null,
  soundsLike: [],
  partOfSpeech: null,
  citationForm: null,
  packId: 'en:es',
  chapterId: 'c',
});

/** Open parts, each a list of [word id, state]. Every word is also in `states`, with `extra` words of closed parts. */
function skyOf(
  parts: [string, WordState][][],
  current = 0,
  lines: [string, string][][] = [],
  extra: [string, WordState][] = [],
  keys = 0,
  earned = keys,
): PartsSky {
  return {
    current: parts.length === 0 ? -1 : current,
    parts: parts.map((part, index) => ({
      id: `p${index}`,
      groupId: 'g',
      groupTitle: 'Group', groupColor: null, groupIcon: null, toKey: null,
      number: index + 1,
      entries: part.map(([id, state]) => ({ word: word(id), state, due: false, toCheck: false })),
      stars: part.map(([id, state], i) => ({ id, x: i / 10, y: 0.5, state, due: false })),
      lines: lines[index] ?? [],
    })),
    states: new Map([...parts.flat(), ...extra]),
    keys,
    earned,
  };
}

describe('summarizeSession', () => {
  it('counts a word of a closed part (a quick check) in the gains', () => {
    const summary = summarizeSession(skyOf([], 0, [], [['z', 'new']]), skyOf([], 0, [], [['z', 'learning']]), ['z']);
    expect(summary).toEqual({ newWords: 1, movedUp: 0, sky: null, keysEarned: 0, firstKey: false });
  });

  it('lights every star of a part opened since the session began', () => {
    const summary = summarizeSession(skyOf([]), skyOf([[['a', 'learning']]]), ['a']);
    expect(summary.sky?.steps.map((step) => step.id)).toEqual(['a']);
  });

  const before = skyOf([
    [
      ['a', 'learning'],
      ['b', 'new'],
      ['c', 'new'],
    ],
    [['d', 'familiar']],
  ]);
  const after = skyOf(
    [
      [
        ['a', 'familiar'],
        ['b', 'learning'],
        ['c', 'new'],
      ],
      [['d', 'familiar']],
    ],
    0,
    [[['a', 'b']]],
  );

  it('counts the new words and the known words that moved up, and picks the part it brightened', () => {
    const summary = summarizeSession(before, after, ['b', 'a']);
    expect(summary.newWords).toBe(1);
    expect(summary.movedUp).toBe(1);
    expect(summary.sky?.part.number).toBe(1);
    expect(summary.sky?.steps.map((step) => [step.id, step.from.state, step.to.state])).toEqual([
      ['b', 'new', 'learning'],
      ['a', 'learning', 'familiar'],
    ]);
  });

  it('shows the part being studied, with nothing to light, after a session that brightened nothing', () => {
    const summary = summarizeSession(before, before, ['d']);
    expect(summary.sky?.part.number).toBe(1);
    expect(summary.sky?.steps).toEqual([]);
  });

  it('has no sky when no part is open', () => {
    expect(summarizeSession(skyOf([]), skyOf([]), [])).toEqual({ newWords: 0, movedUp: 0, sky: null, keysEarned: 0, firstKey: false });
  });

  it('counts the keys the session earned, and none when it earned none', () => {
    const sky = (keys: number) => skyOf([[['a', 'learning']]], 0, [], [], keys);
    expect(summarizeSession(sky(0), sky(1), ['a']).keysEarned).toBe(1);
    expect(summarizeSession(sky(2), sky(2), ['a']).keysEarned).toBe(0);
  });

  it("tells the learner's first key ever from a later one", () => {
    const sky = (keys: number, earned: number) => skyOf([[['a', 'learning']]], 0, [], [], keys, earned);
    expect(summarizeSession(sky(0, 0), sky(1, 1), ['a']).firstKey).toBe(true);
    // A key spent earlier still counts as earned.
    expect(summarizeSession(sky(0, 1), sky(1, 2), ['a']).firstKey).toBe(false);
  });

  it('can show the part of a word asked when nothing brightened, as a Repaso does', () => {
    const sky = skyOf([[['a', 'learning']], [['b', 'learning']]]);
    const focused = focusOnWord(sky, 'b');
    expect(summarizeSession(focused, focused, ['b']).sky?.part.number).toBe(2);
    expect(focusOnWord(sky, 'not-open')).toBe(sky);
    expect(focusOnWord(sky, undefined)).toBe(sky);
  });
});
