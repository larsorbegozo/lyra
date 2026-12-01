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
    color: null,
    icon: null,
    parts: [
      { id: 'p1', wordIds: ['a', 'b'] },
      { id: 'p2', wordIds: ['c', 'd'] },
    ],
  },
  { id: 'g2', title: 'Dos', color: null, icon: null, parts: [{ id: 'p3', wordIds: ['e', 'f'] }] },
];
const input = (over: Partial<PartsSkyInput>): PartsSkyInput => ({
  groups,
  openPartIds: new Set(['p1', 'p3']),
  finishedPartIds: new Set(),
  toKey: new Map(),
  entries: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => entry(id)),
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
    const sky = buildPartsSky(input({ taught: ['a', 'e'] }));
    expect(sky.parts[sky.current]?.id).toBe('p3');
  });

  it('passes over a finished part, and over answers that are not teaching', () => {
    const sky = buildPartsSky(input({ finishedPartIds: new Set(['p3']), taught: ['a', 'e'] }));
    expect(sky.parts[sky.current]?.id).toBe('p1');
    expect(buildPartsSky(input({ taught: ['e'] })).parts[0]?.id).toBe('p1');
  });

  it('falls back to the last open part when every open part is finished, and to none when none is open', () => {
    expect(buildPartsSky(input({ finishedPartIds: new Set(['p1', 'p3']) })).current).toBe(1);
    expect(buildPartsSky(input({ openPartIds: new Set() })).current).toBe(-1);
  });

  it('draws a small constellation of the part once all its words are known, and counts its lit stars', () => {
    const known = buildPartsSky(input({ entries: [entry('a', 'familiar'), entry('b', 'mastered'), entry('e')] }));
    expect(known.parts[0]?.lines).toEqual([['a', 'b']]);
    const short = buildPartsSky(input({ entries: [entry('a', 'learning'), entry('b', 'familiar'), entry('e')] }));
    expect(short.parts[0]?.lines).toEqual([]);
    expect(litStars(short.parts[0]!)).toBe(2);
    expect(short.states.get('e')).toBe('new');
  });
});
