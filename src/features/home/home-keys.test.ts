import type { KeyList } from '@/features/groups/key-list';

import { homeKeysOf } from './home-keys';

const next = { groupId: 'g', partId: 'g.1', groupTitle: 'Verbos', color: null, icon: null, number: 1, done: 14, needed: 16, waiting: 0 };
const list = (over: Partial<KeyList> = {}): KeyList => ({ keys: 0, earned: 0, onTheWay: [next], next, freePicks: 0, items: [], ...over });
const marks = { seen: 0, hidden: 0 };

describe('homeKeysOf', () => {
  it('shows the chip while a key can be earned or is held, and not once everything is open', () => {
    expect(homeKeysOf(list(), marks, true).chip).toBe(true);
    expect(homeKeysOf(list({ next: null, keys: 1, earned: 1 }), marks, true).chip).toBe(true);
    expect(homeKeysOf(list({ next: null }), marks, true).chip).toBe(false);
  });

  it('turns gold for a key earned since the list was last opened', () => {
    expect(homeKeysOf(list({ keys: 1, earned: 2 }), { seen: 1, hidden: 0 }, true).fresh).toBe(true);
    expect(homeKeysOf(list({ keys: 1, earned: 2 }), { seen: 2, hidden: 0 }, true).fresh).toBe(false);
    // A key already spent is nothing to look at.
    expect(homeKeysOf(list({ keys: 0, earned: 2 }), marks, true).fresh).toBe(false);
  });

  it('says why there is nothing new: open a part with a key, else finish the closest part', () => {
    expect(homeKeysOf(list({ keys: 1, earned: 1 }), marks, false).noNewWords).toEqual({ kind: 'open' });
    expect(homeKeysOf(list({ freePicks: 1 }), marks, false).noNewWords).toEqual({ kind: 'open' });
    expect(homeKeysOf(list(), marks, false).noNewWords).toEqual({ kind: 'finish', next });
    expect(homeKeysOf(list(), marks, true).noNewWords).toBeNull();
    expect(homeKeysOf(list({ next: null }), marks, false).noNewWords).toBeNull();
  });

  it('shows the notice until it is hidden, and again for the next key, but not when Aprender says it', () => {
    const held = list({ keys: 1, earned: 1 });
    expect(homeKeysOf(held, marks, true).notice).toBe(true);
    expect(homeKeysOf(held, { seen: 0, hidden: 1 }, true).notice).toBe(false);
    expect(homeKeysOf(list({ keys: 2, earned: 2 }), { seen: 0, hidden: 1 }, true).notice).toBe(true);
    expect(homeKeysOf(held, marks, false).notice).toBe(false);
  });
});
