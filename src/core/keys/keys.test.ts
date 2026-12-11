import { keyState, partsInTeachingOrder, starterPartIds } from './keys';
import type { PartUnlock, UnlockSource } from './keys';

const words = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix}-${i}`);

const groups = [
  { id: 'a', suggested: false, parts: [{ id: 'a.1', wordIds: words('a1', 10) }, { id: 'a.2', wordIds: words('a2', 10) }] },
  { id: 'b', suggested: false, parts: [{ id: 'b.1', wordIds: words('b1', 15) }] },
  { id: 'c', suggested: false, parts: [{ id: 'c.1', wordIds: words('c1', 10) }] },
  { id: 'd', suggested: false, parts: [{ id: 'd.1', wordIds: words('d1', 10) }] },
];

const unlock = (partId: string, source: UnlockSource, hour = 10): PartUnlock => ({
  id: `${partId}-${source}-${hour}`,
  packId: 'p',
  packVersion: 1,
  partId,
  source,
  unlockedAt: `2026-01-01T${hour}:00:00.000Z`,
  localDate: '2026-01-01',
  deviceId: 'device-a',
});

/** What the answers say, for a learner whose first rated answer was at `firstAnsweredAt`. */
const history = (
  learned: ReadonlySet<string>,
  firstAnsweredAt: string | null = null,
  waiting: ReadonlySet<string> = new Set(),
) => ({ learned, waiting, firstAnsweredAt });

const starters = [unlock('a.1', 'starter'), unlock('b.1', 'starter'), unlock('c.1', 'starter')];

describe('keyState', () => {
  it('gives a new learner three free picks, no keys and the first part of every group to choose from', () => {
    const state = keyState(groups, [], history(new Set()));
    expect(state.freePicks).toBe(3);
    expect(state.keys).toBe(0);
    expect(state.nextPartIds).toEqual(['a.1', 'b.1', 'c.1', 'd.1']);
  });

  it('finishes a part at four fifths of its words, rounded up', () => {
    const learnedOf = (count: number) =>
      keyState(groups, starters, history(new Set(words('a1', count)))).finishedPartIds.has('a.1');
    expect(learnedOf(7)).toBe(false);
    expect(learnedOf(8)).toBe(true);
    // 4/5 of 15 is exactly 12.
    expect(keyState(groups, starters, history(new Set(words('b1', 11)))).keys).toBe(0);
    expect(keyState(groups, starters, history(new Set(words('b1', 12)))).keys).toBe(1);
  });

  it('only finishes open parts', () => {
    expect(keyState(groups, [], history(new Set(words('a1', 10)))).finishedPartIds.size).toBe(0);
  });

  it('spends one key per part opened with a key', () => {
    const learned = new Set([...words('a1', 8), ...words('c1', 8)]);
    expect(keyState(groups, starters, history(learned)).keys).toBe(2);
    expect(keyState(groups, [...starters, unlock('a.2', 'key')], history(learned)).keys).toBe(1);
  });

  it('lets parts opened by the placement test earn keys', () => {
    expect(keyState(groups, [unlock('a.1', 'placement')], history(new Set(words('a1', 8)))).keys).toBe(1);
  });

  it('never holds more keys than there are locked parts', () => {
    const everything = new Set(groups.flatMap((group) => group.parts.flatMap((part) => part.wordIds)));
    expect(keyState(groups, starters, history(everything))).toMatchObject({
      keys: 2,
      canEarnKey: false,
    });
    const all = [...starters, unlock('a.2', 'key'), unlock('d.1', 'key')];
    expect(keyState(groups, all, history(everything))).toMatchObject({
      keys: 0,
      freePicks: 0,
      nextPartIds: [],
    });
  });

  it('counts a part two devices opened once, by its earliest unlock', () => {
    const learned = new Set([...words('a1', 8), ...words('c1', 8)]);
    const twice = [...starters, unlock('a.2', 'key', 11), unlock('a.2', 'key', 12)];
    expect(keyState(groups, twice, history(learned)).keys).toBe(1);
  });

  it('never goes below zero when two devices spent the same key on different parts', () => {
    const spent = [...starters, unlock('a.2', 'key', 11), unlock('d.1', 'key', 12)];
    expect(keyState(groups, spent, history(new Set(words('a1', 8)))).keys).toBe(0);
  });
});

describe('words waiting for another day', () => {
  it('are counted per part, apart from the learned ones, and do not bring the key closer', () => {
    const state = keyState(
      groups.map((group) => ({ ...group, suggested: group.id === 'a' })),
      [],
      history(new Set(words('a1', 3)), null, new Set(words('a1', 5).slice(3))),
    );
    expect(state.progress.get('a.1')).toEqual({ done: 3, needed: 8, waiting: 2 });
    expect(state.keys).toBe(0);
  });
});

describe('suggested parts, before the learner has chosen', () => {
  const suggested = groups.map((group) => ({
    ...group,
    suggested: group.id === 'a' || group.id === 'b',
  }));

  it('are open and can finish, but spend no free pick and can still be picked', () => {
    const state = keyState(suggested, [], history(new Set(words('a1', 8))));
    expect([...state.openPartIds]).toEqual(['a.1', 'b.1']);
    expect(state.nextPartIds).toEqual(['a.2', 'c.1', 'd.1']);
    expect(state).toMatchObject({ freePicks: 3, keys: 1, canEarnKey: true });
    expect(state.progress.get('a.1')).toEqual({ done: 8, needed: 8, waiting: 0 });
  });

  it('stay open when a key is spent', () => {
    const state = keyState(suggested, [unlock('a.2', 'key')], history(new Set(words('a1', 8))));
    expect([...state.openPartIds].sort()).toEqual(['a.1', 'a.2', 'b.1']);
    expect(state.keys).toBe(0);
  });

  it('stay open when the learner studied before choosing, so a free pick closes nothing they were studying', () => {
    // The unlock in `unlock` is at 10:00; the first answer came at 09:00.
    const state = keyState(suggested, [unlock('c.1', 'starter')], history(new Set(), '2026-01-01T09:00:00.000Z'));
    expect([...state.openPartIds].sort()).toEqual(['a.1', 'b.1', 'c.1']);
    expect(state).toMatchObject({ picked: true, freePicks: 2 });
  });

  it('close for a learner whose first answer came after choosing', () => {
    const state = keyState(suggested, [unlock('c.1', 'starter')], history(new Set(), '2026-01-01T11:00:00.000Z'));
    expect([...state.openPartIds]).toEqual(['c.1']);
  });

  it('close once the learner picks or is placed', () => {
    for (const source of ['starter', 'placement'] as const) {
      const state = keyState(suggested, [unlock('c.1', source)], history(new Set()));
      expect([...state.openPartIds]).toEqual(['c.1']);
    }
  });
});

describe('starterPartIds', () => {
  it('opens the next free part of each chosen group, in order, up to the free picks', () => {
    const fresh = keyState(groups, [], history(new Set()));
    expect(fresh.picked).toBe(false);
    expect(starterPartIds(groups, fresh, ['d', 'a', 'b', 'c'])).toEqual(['d.1', 'a.1', 'b.1']);
  });

  it('skips a group it does not know or has nothing to pick, and opens none once the picks are used', () => {
    const placed = keyState(groups, [unlock('a.1', 'placement')], history(new Set()));
    expect(placed.picked).toBe(false);
    expect([...placed.placedPartIds]).toEqual(['a.1']);
    expect(starterPartIds(groups, placed, ['x', 'a', 'b'])).toEqual(['a.2', 'b.1']);
    expect(starterPartIds(groups, keyState(groups, starters, history(new Set())), ['d'])).toEqual([]);
  });
});

describe('partsInTeachingOrder', () => {
  it("lists every group's first part, then the second parts", () => {
    expect(partsInTeachingOrder(groups).map((part) => part.id)).toEqual(['a.1', 'b.1', 'c.1', 'd.1', 'a.2']);
  });

  it('puts the suggested groups first within each round, keeping the pack order otherwise', () => {
    const suggested = groups.map((group) => ({ ...group, suggested: group.id === 'c' || group.id === 'a' }));
    expect(partsInTeachingOrder(suggested).map((part) => part.id)).toEqual(['a.1', 'c.1', 'b.1', 'd.1', 'a.2']);
  });
});
