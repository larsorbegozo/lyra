import type { WordState } from '@/core/learning';
import type { StoredWord } from '@/data/word-repository';

import { buildPartsSky, litStars } from './parts-sky';
import type { PartsSkyInput } from './parts-sky';

const entry = (id: string, state: WordState = 'new') => ({
  word: { id, term: id, packId: 'en:es', chapterId: null } as StoredWord,
  state,
  due: false,
  toCheck: false,
});

const groups = [
  {
    id: 'g1',
    title: 'Uno',
    parts: [
      { id: 'p1', wordIds: ['a', 'b'] },
      { id: 'p2', wordIds: ['c', 'd'] },
    ],
  },
  { id: 'g2', title: 'Dos', parts: [{ id: 'p3', wordIds: ['e', 'f'] }] },
];
const input = (over: Partial<PartsSkyInput>): PartsSkyInput => ({
  groups,
  openPartIds: new Set(['p1', 'p3']),
  finishedPartIds: new Set(),
  entries: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => entry(id)),
  learned: [],
  taught: [],
  keys: 0,
  ...over,
});

describe('buildPartsSky', () => {
  it('lists only the open parts, with their group and number', () => {
    const sky = buildPartsSky(input({ openPartIds: new Set(['p1', 'p2']) }));
    expect(sky.parts.map((part) => [part.id, part.groupTitle, part.number])).toEqual([
      ['p1', 'Uno', 1],
      ['p2', 'Uno', 2],
    ]);
  });

  it('studies the first open part before anything is taught', () => {
    expect(buildPartsSky(input({})).current).toBe(0);
  });

  it('studies the part of the word taught last', () => {
    const sky = buildPartsSky(input({ learned: ['a', 'e'], taught: ['a', 'e'] }));
    expect(sky.parts[sky.current]?.id).toBe('p3');
  });

  it('passes over a finished part, and over answers that are not teaching', () => {
    const sky = buildPartsSky(
      input({
        finishedPartIds: new Set(['p3']),
        learned: ['a', 'e'],
        taught: ['a', 'e'],
      }),
    );
    expect(sky.parts[sky.current]?.id).toBe('p1');
    expect(buildPartsSky(input({ learned: ['e', 'a'], taught: ['e'] })).parts[0]?.id).toBe('p1');
  });

  it('falls back to the last open part when every open part is finished, and to none when none is open', () => {
    expect(buildPartsSky(input({ finishedPartIds: new Set(['p1', 'p3']) })).current).toBe(1);
    expect(buildPartsSky(input({ openPartIds: new Set() })).current).toBe(-1);
  });

  it("joins the part's learned words in order and counts its lit stars", () => {
    const sky = buildPartsSky(
      input({
        entries: [entry('a', 'learning'), entry('b', 'familiar'), entry('e')],
        learned: ['b', 'e', 'a'],
      }),
    );
    expect(sky.parts[0]?.lines).toEqual([['b', 'a']]);
    expect(litStars(sky.parts[0]!)).toBe(2);
    expect(sky.states.get('e')).toBe('new');
  });
});
