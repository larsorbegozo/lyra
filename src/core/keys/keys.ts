// Which parts of a pack's word groups are open and what the learner can open next (docs/ARCHITECTURE.md, Word groups and
// keys). Everything here is derived from the unlocks and the learned words; no balance is ever stored.

export const UNLOCK_SOURCES = ['starter', 'key', 'placement'] as const;
export type UnlockSource = (typeof UNLOCK_SOURCES)[number];

/** One decision to open a part, as stored in `part_unlocks`. Never changed or removed. */
export interface PartUnlock {
  id: string;
  packId: string;
  packVersion: number;
  partId: string;
  source: UnlockSource;
  unlockedAt: string;
  localDate: string;
  deviceId: string;
}

/** A group's parts in the order they open, each with its words. */
export interface GroupParts {
  id: string;
  parts: readonly { id: string; wordIds: readonly string[] }[];
}

/** The groups a learner opens without a key. */
export const FREE_PICKS = 3;
/** A word is learned once it has been answered right on this many different local dates. */
export const LEARNED_DATES = 2;
/** The share of a part's words that must be learned to finish it: four in five, rounded up. */
const wordsToFinish = (words: number): number => Math.ceil((words * 4) / 5);

export interface KeyState {
  openPartIds: ReadonlySet<string>;
  finishedPartIds: ReadonlySet<string>;
  /** The next locked part of each group that has one: all that can be opened now. */
  nextPartIds: readonly string[];
  freePicks: number;
  keys: number;
}

export function keyState(
  groups: readonly GroupParts[],
  unlocks: readonly PartUnlock[],
  learned: ReadonlySet<string>,
): KeyState {
  // Two offline devices may open the same part: it counts once, as its earliest unlock says.
  const openedBy = new Map<string, UnlockSource>();
  const oldestFirst = [...unlocks].sort((a, b) => a.unlockedAt.localeCompare(b.unlockedAt) || a.id.localeCompare(b.id));
  for (const { partId, source } of oldestFirst) if (!openedBy.has(partId)) openedBy.set(partId, source);

  const parts = groups.flatMap((group) => group.parts);
  const open = parts.filter((part) => openedBy.has(part.id));
  const finished = open.filter(
    (part) => part.wordIds.filter((id) => learned.has(id)).length >= wordsToFinish(part.wordIds.length),
  );
  const opened = (source: UnlockSource) => open.filter((part) => openedBy.get(part.id) === source).length;
  const locked = parts.length - open.length;
  const nextPartIds = groups.flatMap((group) => group.parts.find((part) => !openedBy.has(part.id))?.id ?? []);

  return {
    openPartIds: new Set(open.map((part) => part.id)),
    finishedPartIds: new Set(finished.map((part) => part.id)),
    nextPartIds,
    freePicks: Math.max(0, Math.min(FREE_PICKS - opened('starter'), nextPartIds.length)),
    // No spare keys: never more than there are parts left to open.
    keys: Math.max(0, Math.min(finished.length - opened('key'), locked)),
  };
}

/** Whether this part may be opened this way now. The placement test needs no key, only the order of the parts. */
export function canOpen(state: KeyState, partId: string, source: UnlockSource): boolean {
  if (!state.nextPartIds.includes(partId)) return false;
  if (source === 'starter') return state.freePicks > 0;
  if (source === 'key') return state.keys > 0;
  return true;
}
