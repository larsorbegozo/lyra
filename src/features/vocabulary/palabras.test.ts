import { keyState } from '@/core/keys';
import type { PartUnlock } from '@/core/keys';

import type { InstalledPack } from '../constellation/load-installed-packs';
import { buildPalabras, learnedShare, lyraLine } from './palabras';
import type { GroupTile } from './palabras';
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
    const taught = { word: { id: 'a' }, state: 'learning', due: false, toCheck: false } as WordEntry;
    const [food, clothes] = buildPalabras([taught], [pack(['p1'], [])]).tiles;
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
    expect(tiles[1]).toMatchObject({ parts: [false], started: true });
  });

  it('has no tiles and hides nothing without groups', () => {
    const { tiles, closed } = buildPalabras([], []);
    expect(tiles).toEqual([]);
    expect(closed.size).toBe(0);
  });

  it('adds up the learned words of the groups', () => {
    const taught = { word: { id: 'd' }, state: 'learning', due: false, toCheck: false } as WordEntry;
    expect(buildPalabras([taught], [pack(['p3'], [])]).learned).toBe(1);
    expect(buildPalabras([], []).learned).toBe(0);
  });
});

describe('lyraLine', () => {
  const tile = (title: string, learned: number, total: number) => ({ title, learned, total }) as GroupTile;
  const line = (...tiles: GroupTile[]) =>
    lyraLine({ tiles, learned: tiles.reduce((sum, t) => sum + t.learned, 0), total: tiles.reduce((sum, t) => sum + t.total, 0) });

  it('invites a learner who has nothing yet, and cheers one who has it all', () => {
    expect(line(tile('A', 0, 8))).toEqual({ key: 'none' });
    expect(line(tile('A', 8, 8))).toEqual({ key: 'all' });
  });

  it('names the topic closest to done once a step or less is left of it', () => {
    expect(line(tile('A', 14, 20), tile('B', 18, 20), tile('C', 20, 20))).toEqual({ key: 'almost', count: 2, title: 'B' });
  });

  it('counts the words otherwise, and ignores a small topic not started', () => {
    expect(line(tile('A', 10, 30), tile('B', 0, 4))).toEqual({ key: 'started', count: 10 });
  });
});

describe('learnedShare', () => {
  it('rounds down, so only a finished group reads 100%', () => {
    expect(learnedShare(128, 597)).toBe(0.21);
    expect(learnedShare(596, 597)).toBe(0.99);
    expect(learnedShare(597, 597)).toBe(1);
  });

  it('is nothing for a group without words', () => {
    expect(learnedShare(0, 0)).toBe(0);
  });
});
