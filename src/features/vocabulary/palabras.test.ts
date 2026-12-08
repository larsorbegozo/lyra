import { keyState } from '@/core/keys';
import type { PartUnlock } from '@/core/keys';

import type { InstalledPack } from '../constellation/load-installed-packs';
import { bandProgress, buildPalabras, groupStar } from './palabras';
import type { WordEntry } from './word-entries';

const groups = [
  {
    id: 'g1',
    title: 'Comida',
    subtitle: null,
    color: 'coral',
    icon: 'apple',
    suggested: true,
    parts: [
      { id: 'p1', wordIds: ['a', 'b'] },
      { id: 'p2', wordIds: ['c'] },
    ],
  },
  { id: 'g2', title: 'Ropa', subtitle: null, color: null, icon: null, suggested: false, parts: [{ id: 'p3', wordIds: ['d'] }] },
];

function pack(open: string[], learned: string[]): InstalledPack {
  const unlocks: PartUnlock[] = open.map((partId) => ({
    id: partId,
    packId: 'x:y',
    packVersion: 1,
    partId,
    source: 'starter',
    unlockedAt: '2026-01-01T00:00:00.000Z',
    localDate: '2026-01-01',
    deviceId: 'device',
  }));
  const words = new Set(learned);
  const state = keyState(groups, unlocks, { learned: words, waiting: new Set<string>(), firstAnsweredAt: null });
  return { packId: 'x:y', packVersion: 1, targetLanguage: 'x', groups, state, learned: words };
}

describe('buildPalabras', () => {
  it('counts a group’s learned words out of all of them, closed parts included', () => {
    const [food, clothes] = buildPalabras([], [pack(['p1'], ['a'])]).tiles;
    expect(food).toMatchObject({ parts: [true, false], learned: 1, total: 3 });
    expect(clothes).toMatchObject({ parts: [false], learned: 0, total: 1 });
  });

  it('names the words of closed parts, so no list shows them', () => {
    const { closed, groupOf } = buildPalabras([], [pack(['p1'], [])]);
    expect([...closed].sort()).toEqual(['c', 'd']);
    expect(groupOf.get('d')).toBe('Ropa');
  });

  it('lists a studied word of a closed part, and shows its group as started', () => {
    // A word studied before parts existed is still reviewed, so it can be looked up.
    const studied = { word: { id: 'd' }, state: 'learning', due: true, toCheck: false } as WordEntry;
    const { closed, tiles } = buildPalabras([studied], [pack(['p1'], [])]);
    expect([...closed]).toEqual(['c']);
    expect(tiles[1]).toMatchObject({ parts: [false], started: true, due: 1 });
  });

  it('has no tiles and hides nothing without groups', () => {
    const { tiles, closed } = buildPalabras([], []);
    expect(tiles).toEqual([]);
    expect(closed.size).toBe(0);
  });

  it('counts the learned words of every pack once', () => {
    expect(buildPalabras([], [pack(['p1'], ['a', 'd'])]).learned).toBe(2);
    expect(buildPalabras([], []).learned).toBe(0);
  });

  it('gives each group a star from its words’ states', () => {
    const entry = (id: string, state: WordEntry['state'], due = false) =>
      ({ word: { id }, state, due, toCheck: false }) as WordEntry;
    const [food] = buildPalabras([entry('a', 'familiar'), entry('b', 'familiar', true)], [pack(['p1'], [])]).tiles;
    expect(food.star).toEqual({ state: 'familiar', due: true });
  });
});

describe('a completed group', () => {
  it('is one with every word learned, closed parts included', () => {
    const [food, clothes] = buildPalabras([], [pack(['p1'], ['a', 'b', 'd'])]).tiles;
    expect(food.complete).toBe(false);
    expect(clothes.complete).toBe(true);
  });
});

describe('groupStar', () => {
  it('is Nueva until a word is studied', () => {
    expect(groupStar(['new', 'new'], false)).toEqual({ state: 'new', due: false });
    expect(groupStar([], false).state).toBe('new');
  });

  it('is Aprendiendo once a word is studied, and Familiar from half the words Familiar or better', () => {
    expect(groupStar(['learning', 'new', 'new'], false).state).toBe('learning');
    expect(groupStar(['familiar', 'new', 'new'], false).state).toBe('learning');
    expect(groupStar(['familiar', 'mastered', 'new', 'new'], false).state).toBe('familiar');
  });

  it('is Dominada only when every word is', () => {
    expect(groupStar(['mastered', 'mastered'], false).state).toBe('mastered');
    expect(groupStar(['mastered', 'familiar'], false).state).toBe('familiar');
  });

  it('goes down when words are forgotten', () => {
    expect(groupStar(['mastered', 'learning'], false).state).toBe('familiar');
    expect(groupStar(['learning', 'learning'], false).state).toBe('learning');
  });

  it('carries whether a review is waiting', () => {
    expect(groupStar(['learning'], true)).toEqual({ state: 'learning', due: true });
  });
});

describe('bandProgress', () => {
  it('rounds down, so only a finished pack reads 100%', () => {
    expect(bandProgress(128, 597)).toEqual({ share: 0.21, underOne: false, segments: 2 });
    expect(bandProgress(596, 597)).toEqual({ share: 0.99, underOne: false, segments: 9 });
    expect(bandProgress(597, 597)).toEqual({ share: 1, underOne: false, segments: 10 });
  });

  it('never reads as nothing once a word is learned', () => {
    expect(bandProgress(1, 597)).toEqual({ share: 0, underOne: true, segments: 0 });
    expect(bandProgress(0, 597).underOne).toBe(false);
    expect(bandProgress(0, 0).share).toBe(0);
  });
});
