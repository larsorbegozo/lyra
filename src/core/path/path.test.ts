import { NEW_PER_STEP, REVIEW_EVERY_PARTS, ZONE_COUNT, buildPath, doneNodeIds, masteryStars, pathState, reviewWordIds, splitSteps } from './path';

const words = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix}-${i}`);
const group = (id: string, sizes: readonly number[]) => ({
  id,
  suggested: false,
  parts: sizes.map((size, index) => ({ id: `${id}.${index + 1}`, wordIds: words(`${id}${index + 1}`, size) })),
});

describe('splitSteps', () => {
  it('cuts a part into steps of at most NEW_PER_STEP words, the longer ones first', () => {
    expect(splitSteps(words('w', 13)).map((step) => step.length)).toEqual([5, 4, 4]);
    expect(splitSteps(words('w', 11)).map((step) => step.length)).toEqual([6, 5]);
    expect(splitSteps(words('w', 7)).map((step) => step.length)).toEqual([4, 3]);
    expect(splitSteps(words('w', 6)).map((step) => step.length)).toEqual([6]);
    expect(splitSteps(words('w', 1)).map((step) => step.length)).toEqual([1]);
  });

  it('keeps every word once, in order, and never makes a step bigger than the limit', () => {
    for (let count = 0; count <= 25; count++) {
      const all = words('w', count);
      const steps = splitSteps(all);
      expect(steps.flat()).toEqual(all);
      expect(steps.every((step) => step.length >= 1 && step.length <= NEW_PER_STEP)).toBe(true);
    }
  });

  it('gives no steps to a part without words', () => {
    expect(splitSteps([])).toEqual([]);
  });
});

describe('buildPath', () => {
  const groups = [group('a', [8, 11]), group('b', [4, 5, 6]), group('c', [10])];
  const nodes = buildPath(groups);

  it('lists parts in teaching order: every first part, then every second part, and so on', () => {
    const parts = [...new Set(nodes.flatMap((node) => (node.kind === 'step' ? [node.partId] : [])))];
    expect(parts).toEqual(['a.1', 'b.1', 'c.1', 'a.2', 'b.2', 'b.3']);
  });

  it('puts a review node after every REVIEW_EVERY_PARTS parts, naming the parts it reviews', () => {
    expect(REVIEW_EVERY_PARTS).toBe(2);
    const reviews = nodes.flatMap((node) => (node.kind === 'review' ? [node] : []));
    expect(reviews.map((node) => node.partIds)).toEqual([
      ['a.1', 'b.1'],
      ['c.1', 'a.2'],
      ['b.2', 'b.3'],
    ]);
    const index = nodes.findIndex((node) => node.id === 'review#b.1');
    expect(nodes[index - 1]).toMatchObject({ kind: 'step', partId: 'b.1', stepIndex: 0 });
  });

  it('numbers each step and its siblings, with stable ids', () => {
    const steps = nodes.flatMap((node) => (node.kind === 'step' && node.partId === 'a.2' ? [node] : []));
    expect(steps.map((node) => [node.id, node.stepIndex, node.stepCount])).toEqual([
      ['a.2#0', 0, 2],
      ['a.2#1', 1, 2],
    ]);
  });

  it('puts first parts in zone 0, second parts in zone 1, later ones in the last zone', () => {
    const zoneOf = (partId: string) => nodes.find((node) => node.kind === 'step' && node.partId === partId)?.zone;
    expect(zoneOf('a.1')).toBe(0);
    expect(zoneOf('b.2')).toBe(1);
    expect(zoneOf('b.3')).toBe(ZONE_COUNT - 1);
  });

  it('never goes back to an earlier zone', () => {
    const zones = nodes.map((node) => node.zone);
    expect(zones).toEqual([...zones].sort((a, b) => a - b));
  });

  it('is the same for the same pack', () => {
    expect(buildPath(groups)).toEqual(nodes);
  });
});

describe('pathState', () => {
  const nodes = buildPath([group('a', [8, 8]), group('b', [4])]);

  it('starts at the first node of the path', () => {
    const state = pathState(nodes, new Set());
    expect(state.nextNode?.id).toBe('a.1#0');
    expect(state.completedPartIds.size).toBe(0);
    expect(state.openZoneCount).toBe(1);
  });

  it('moves on one step at a time and completes a part with its last step', () => {
    const afterFirst = pathState(nodes, new Set(['a.1#0']));
    expect(afterFirst.nextNode?.id).toBe('a.1#1');
    expect(afterFirst.completedPartIds.has('a.1')).toBe(false);
    const afterPart = pathState(nodes, new Set(['a.1#0', 'a.1#1']));
    expect(afterPart.completedPartIds).toEqual(new Set(['a.1']));
    expect(afterPart.nextNode?.id).toBe('b.1#0');
  });

  it('opens the next zone only when the line reaches it', () => {
    const doneZoneOne = nodes.filter((node) => node.zone === 0).map((node) => node.id);
    expect(pathState(nodes, new Set(doneZoneOne)).openZoneCount).toBe(2);
    expect(pathState(nodes, new Set(doneZoneOne.slice(0, -1))).openZoneCount).toBe(1);
  });

  it('shows every zone and has no next node when the whole path is done', () => {
    const state = pathState(nodes, new Set(nodes.map((node) => node.id)));
    expect(state.nextNode).toBeNull();
    expect(state.openZoneCount).toBe(ZONE_COUNT);
  });

  it('makes a review node the next one when it is the first left', () => {
    const state = pathState(nodes, new Set(['a.1#0', 'a.1#1', 'b.1#0']));
    expect(state.nextNode).toMatchObject({ kind: 'review', id: 'review#b.1' });
  });
});

describe('masteryStars', () => {
  const part = words('p', 10);
  const some = (count: number) => new Set(part.slice(0, count));
  const none = new Set<string>();

  it('is zero until four in five words are learned', () => {
    expect(masteryStars(part, { learned: some(7), familiar: none, mastered: none })).toBe(0);
    expect(masteryStars(part, { learned: some(8), familiar: none, mastered: none })).toBe(1);
  });

  it('adds a star for each level four in five words reach', () => {
    expect(masteryStars(part, { learned: some(10), familiar: some(8), mastered: some(7) })).toBe(2);
    expect(masteryStars(part, { learned: some(10), familiar: some(9), mastered: some(8) })).toBe(3);
  });

  it('never shows a higher star without the lower one', () => {
    expect(masteryStars(part, { learned: some(5), familiar: some(10), mastered: some(10) })).toBe(0);
  });

  it('drops when words are forgotten', () => {
    expect(masteryStars(part, { learned: some(10), familiar: some(10), mastered: some(10) })).toBe(3);
    expect(masteryStars(part, { learned: some(10), familiar: some(10), mastered: some(3) })).toBe(2);
  });

  it('rounds the share up: one word of one needs that word', () => {
    expect(masteryStars(['x'], { learned: new Set(['x']), familiar: none, mastered: none })).toBe(1);
    expect(masteryStars([], { learned: none, familiar: none, mastered: none })).toBe(0);
  });
});

describe('doneNodeIds', () => {
  const nodes = buildPath([group('a', [8]), group('b', [4])]);
  const TAUGHT = '2026-01-01T10:00:00.000Z';
  const history = (introduced: readonly string[], placed: readonly string[] = [], lastSessionStartedAt: string | null = null) => ({
    introducedAt: new Map(introduced.map((id) => [id, TAUGHT] as const)),
    placedPartIds: new Set(placed),
    lastSessionStartedAt,
  });
  const taughtAll = [...words('a1', 8), ...words('b1', 4)];

  it('marks nothing done for a learner with no answers', () => {
    expect(doneNodeIds(nodes, history([])).size).toBe(0);
  });

  it('marks a step done only when every one of its words has been answered', () => {
    const [first, second] = splitSteps(words('a1', 8));
    expect([...doneNodeIds(nodes, history(first.slice(1)))]).toEqual([]);
    expect([...doneNodeIds(nodes, history(first))]).toEqual(['a.1#0']);
    expect(pathState(nodes, doneNodeIds(nodes, history([...first, ...second]))).nextNode?.id).toBe('b.1#0');
  });

  it('skips the steps of a placed part', () => {
    expect(pathState(nodes, doneNodeIds(nodes, history([], ['a.1']))).nextNode?.id).toBe('b.1#0');
  });

  it('keeps a review node open until a session begins after its parts were taught', () => {
    expect(doneNodeIds(nodes, history(words('a1', 8), [], '2026-01-02T09:00:00.000Z')).has('review#b.1')).toBe(false);
    const taught = doneNodeIds(nodes, history(taughtAll));
    expect(taught.has('review#b.1')).toBe(false);
    expect(pathState(nodes, taught).nextNode?.id).toBe('review#b.1');
  });

  it('does not count the session that taught the last step: it began before that answer', () => {
    expect(doneNodeIds(nodes, history(taughtAll, [], '2026-01-01T09:30:00.000Z')).has('review#b.1')).toBe(false);
    expect(doneNodeIds(nodes, history(taughtAll, [], TAUGHT)).has('review#b.1')).toBe(false);
  });

  it('counts a review node done once a later session has begun, of any kind', () => {
    expect(doneNodeIds(nodes, history(taughtAll, [], '2026-01-01T10:00:00.001Z')).has('review#b.1')).toBe(true);
  });

  it('has nothing to review when every part of the node was placed', () => {
    expect(doneNodeIds(nodes, history([], ['a.1', 'b.1'])).has('review#b.1')).toBe(true);
  });

  it('reviews only the parts that were taught, not the placed ones', () => {
    const review = nodes.find((node) => node.kind === 'review');
    if (review?.kind !== 'review') throw new Error('no review node');
    expect(reviewWordIds(review, nodes, new Set()).sort()).toEqual([...words('a1', 8), ...words('b1', 4)].sort());
    expect(reviewWordIds(review, nodes, new Set(['a.1'])).sort()).toEqual(words('b1', 4).sort());
  });

  it('does not hold the path on a part without words', () => {
    const empty = buildPath([group('a', [8]), group('b', [0])]);
    expect(doneNodeIds(empty, history(words('a1', 8), [], '2026-01-02T00:00:00.000Z')).has('review#b.1')).toBe(true);
  });
});
