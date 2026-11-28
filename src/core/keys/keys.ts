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
  /** Whether the pack suggests the group to a new learner. */
  suggested: boolean;
  parts: readonly { id: string; wordIds: readonly string[] }[];
}

/** The groups a learner opens without a key. */
export const FREE_PICKS = 3;
/** A word is learned once it has been answered right on this many different local dates. */
export const LEARNED_DATES = 2;
/** The share of a part's words that must be learned to finish it: four in five, rounded up. */
export const wordsToFinish = (words: number): number => Math.ceil((words * 4) / 5);

export interface KeyState {
  /** The parts words are taught from: opened, or suggested while the learner has not chosen (`suggestedPartIds`). */
  openPartIds: ReadonlySet<string>;
  /** Open only because the learner has not chosen yet: nothing is stored for them, and they can still be picked. */
  suggestedPartIds: ReadonlySet<string>;
  finishedPartIds: ReadonlySet<string>;
  /** The next locked part of each group that has one: what a key can open. */
  nextPartIds: readonly string[];
  /** The next part of each group with nothing stored: what a free pick or the placement test can open. */
  pickablePartIds: readonly string[];
  freePicks: number;
  keys: number;
  /** How many parts of the pack are still closed. */
  lockedParts: number;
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

  // Until the learner has chosen where to start (free picks, or the placement test), the first part of each suggested
  // group is open, so there is something to learn. A key does not choose, so spending one closes none of these.
  const chosen = unlocks.some(({ source }) => source !== 'key');
  const suggestedPartIds = new Set(
    chosen
      ? []
      : groups.flatMap((group) => {
          const first = group.parts[0]?.id;
          return group.suggested && first !== undefined && !openedBy.has(first) ? [first] : [];
        }),
  );
  const isOpen = (id: string) => openedBy.has(id) || suggestedPartIds.has(id);

  const parts = groups.flatMap((group) => group.parts);
  const open = parts.filter((part) => isOpen(part.id));
  const finished = open.filter(
    (part) => part.wordIds.filter((id) => learned.has(id)).length >= wordsToFinish(part.wordIds.length),
  );
  const opened = (source: UnlockSource) => open.filter((part) => openedBy.get(part.id) === source).length;
  const locked = parts.length - open.length;
  const firstOfEachGroup = (wanted: (id: string) => boolean) =>
    groups.flatMap((group) => group.parts.find((part) => wanted(part.id))?.id ?? []);
  const pickablePartIds = firstOfEachGroup((id) => !openedBy.has(id));

  return {
    openPartIds: new Set(open.map((part) => part.id)),
    suggestedPartIds,
    finishedPartIds: new Set(finished.map((part) => part.id)),
    nextPartIds: firstOfEachGroup((id) => !isOpen(id)),
    pickablePartIds,
    freePicks: Math.max(0, Math.min(FREE_PICKS - opened('starter'), pickablePartIds.length)),
    // No spare keys: never more than there are parts left to open.
    keys: Math.max(0, Math.min(finished.length - opened('key'), locked)),
    lockedParts: locked,
  };
}

/** Whether this part may be opened this way now. The placement test needs no key, only the order of the parts. */
export function canOpen(state: KeyState, partId: string, source: UnlockSource): boolean {
  if (source === 'key') return state.keys > 0 && state.nextPartIds.includes(partId);
  if (!state.pickablePartIds.includes(partId)) return false;
  return source === 'placement' || state.freePicks > 0;
}
