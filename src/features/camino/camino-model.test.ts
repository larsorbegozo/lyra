import { ZONE_COUNT, buildPath, doneNodeIds } from '@/core/path';

import { layoutCamino, zoneRamp } from './camino-layout';
import { buildCamino, slotsOf } from './camino-model';
import type { PartFacts } from './camino-model';

const group = (id: string, parts: string[][]) => ({
  id,
  suggested: false,
  parts: parts.map((wordIds, index) => ({ id: `${id}.${index + 1}`, wordIds })),
});
const words = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix}${i}`);
// Teaching order: verbs.1 (12 words, 2 steps), food.1 (6, 1 step), review, verbs.2 (6, 1 step), food.2 (6, 1 step), review.
const groups = [group('verbs', [words('a', 12), words('b', 6)]), group('food', [words('c', 6), words('d', 6)])];
const nodes = buildPath(groups);
const facts = new Map<string, PartFacts>(
  groups.flatMap((g) => g.parts.map((p, i) => [p.id, { groupTitle: g.id, number: i + 1, color: 'teal', icon: 'book', wordIds: p.wordIds }] as const)),
);
const none = new Set<string>();
const levels = { learned: none, familiar: none, mastered: none };
/** Every answer in these tests was given at this time; a session began after it, so a review node opens as soon as its parts are taught. */
const taught = (ids: readonly string[]) => ({
  introducedAt: new Map(ids.map((id) => [id, '2026-01-01T10:00:00.000Z'] as const)),
  lastSessionStartedAt: '2026-01-02T10:00:00.000Z',
});
const build = (introduced: string[], placed: string[] = [], zones = ZONE_COUNT) => {
  const placedIds = new Set(placed);
  const done = doneNodeIds(nodes, { ...taught(introduced), placedPartIds: placedIds });
  return buildCamino(nodes, done, placedIds, facts, levels, zones);
};

describe('buildCamino', () => {
  it('cuts the path into one slice per part and one per review node, with the stars node after a part\'s steps', () => {
    const camino = build([...words('a', 12), ...words('c', 6)]);
    expect(camino.slices.map((s) => [s.id, s.kind, s.tiles.length])).toEqual([
      ['verbs.1', 'part', 2],
      ['food.1', 'part', 1],
      ['review#food.1', 'review', 1],
      ['verbs.2', 'part', 1],
      ['food.2', 'part', 1],
      ['review#food.2', 'review', 1],
    ]);
    expect(camino.slices.map(slotsOf)).toEqual([3, 2, 1, 2, 2, 1]);
  });

  it('numbers tiles along the whole path, so the zigzag goes on across slices', () => {
    expect(build([...words('a', 12), ...words('c', 6)]).slices.map((s) => s.start)).toEqual([0, 3, 5, 6, 8, 10]);
  });

  it('marks done tiles, the next one and the rest', () => {
    const [first] = build(words('a', 6)).slices;
    expect(first!.tiles.map((t) => t.status)).toEqual(['done', 'next']);
    expect(first!.hasNext).toBe(true);
  });

  it('shows only the zones reached, and says when none is hidden', () => {
    const early = build([]);
    expect(early.openZoneCount).toBe(1);
    expect(early.allOpen).toBe(false);
    expect(early.slices.every((s) => s.zone === 0)).toBe(true);
    const later = build([...words('a', 12), ...words('c', 6)]);
    expect(later.slices.some((s) => s.zone === 1)).toBe(true);
    expect(build([...words('a', 12), ...words('c', 6), ...words('b', 6), ...words('d', 6)]).allOpen).toBe(true);
  });

  it('gives stars only to a completed part, never to a placed one', () => {
    const all = { learned: new Set(words('a', 12)), familiar: new Set(words('a', 12)), mastered: new Set<string>() };
    const done = doneNodeIds(nodes, { ...taught(words('a', 12)), placedPartIds: none });
    const [first] = buildCamino(nodes, done, none, facts, all, ZONE_COUNT).slices;
    expect(first).toMatchObject({ completed: true, stars: 2, placed: false });
    const placed = buildCamino(nodes, doneNodeIds(nodes, { ...taught([]), placedPartIds: new Set(['verbs.1']) }), new Set(['verbs.1']), facts, all, ZONE_COUNT);
    expect(placed.slices[0]).toMatchObject({ completed: true, stars: 0, placed: true });
  });

  it('carries each part\'s group icon, and counts the steps done in every zone for the header bar', () => {
    const camino = build(words('a', 12));
    expect(camino.slices[0]?.icon).toBe('book');
    expect(camino.zoneProgress).toHaveLength(ZONE_COUNT);
    expect(camino.zoneProgress.reduce((sum, zone) => sum + zone.done, 0)).toBe(2);
    expect(camino.zoneProgress.reduce((sum, zone) => sum + zone.total, 0)).toBe(5);
  });

  it('counts how far each slice lies past the next step', () => {
    expect(build([]).slices.map((s) => s.ahead)).toEqual([0, 1, 2]);
  });
});

describe('layoutCamino', () => {
  it('lists the slices from the end of the path down to its start, each below the one before', () => {
    const layout = layoutCamino(build([]).slices, 100);
    expect(layout.items.map((s) => s.id)[layout.items.length - 1]).toBe('verbs.1');
    expect(layout.offsets[0]).toBe(100);
    expect(layout.offsets[1]).toBe(100 + layout.heights[0]!);
  });

  it('finds the boundary between zones and ramps the zone number over it', () => {
    const camino = build([...words('a', 12), ...words('c', 6)]);
    const layout = layoutCamino(camino.slices, 0);
    expect(layout.boundaries).toHaveLength(1);
    const { inputs, outputs } = zoneRamp(layout);
    expect(outputs).toEqual([1, 0]);
    expect(inputs[0]).toBeLessThan(inputs[1]!);
  });
});
