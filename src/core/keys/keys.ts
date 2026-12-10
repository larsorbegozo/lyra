// Which parts of a pack's word groups are open and what the learner can open next (docs/ARCHITECTURE.md, Word groups and
// keys). Everything here is derived from the unlocks and the learned words; no balance is ever stored.

import { compareText } from '../text/compare';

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

export interface PartProgress {
  done: number;
  needed: number;
  /** Words not yet learned that were answered right today: they count once they are answered right on another day. */
  waiting: number;
}

export interface KeyState {
  /**
   * The parts words are taught from: opened, or, until the learner has chosen, the first part of each suggested group,
   * for which nothing is stored.
   */
  openPartIds: ReadonlySet<string>;
  /** How far each open part is toward finishing: its learned words, out of those it needs. */
  progress: ReadonlyMap<string, PartProgress>;
  finishedPartIds: ReadonlySet<string>;
  /** The next locked part of each group that has one: what a key can open. */
  nextPartIds: readonly string[];
  /**
   * What a free pick can open: the next part with nothing stored of each group no free pick has opened a part of. A free
   * pick picks a group, so it never opens a second part of one.
   */
  pickablePartIds: readonly string[];
  freePicks: number;
  /** Whether a free pick has been used: onboarding's choice is then made. */
  picked: boolean;
  /** The parts the placement test opened: their words are checked rather than taught. */
  placedPartIds: ReadonlySet<string>;
  keys: number;
  /** Whether finishing one more part would give a key: never when there is already one for every closed part. */
  canEarnKey: boolean;
}

/**
 * The local date each learned word was learned: the one that made LEARNED_DATES days it was answered right. `rated` are
 * rated answers, oldest first. The same rule as `loadPackHistory`'s query, with the date kept.
 */
export function learnedDates(
  rated: readonly { wordId: string; correct: boolean; localDate: string }[],
): Map<string, string> {
  const rightOn = new Map<string, Set<string>>();
  const learnedOn = new Map<string, string>();
  for (const { wordId, correct, localDate } of rated) {
    if (!correct || learnedOn.has(wordId)) continue;
    const days = (rightOn.get(wordId) ?? new Set<string>()).add(localDate);
    rightOn.set(wordId, days);
    if (days.size >= LEARNED_DATES) learnedOn.set(wordId, localDate);
  }
  return learnedOn;
}

/** What the learner's answers in a pack say for the keys. */
export interface PackHistory {
  /** The words learned: answered right on LEARNED_DATES local dates. */
  learned: ReadonlySet<string>;
  /** The words answered right on one day only, and that day is today: not learned yet, and not until another day. */
  waiting: ReadonlySet<string>;
  /** When the pack's first rated answer was given (UTC, ISO 8601), or null before any. */
  firstAnsweredAt: string | null;
}

export function keyState(
  groups: readonly GroupParts[],
  unlocks: readonly PartUnlock[],
  { learned, waiting, firstAnsweredAt }: PackHistory,
): KeyState {
  // Two offline devices may open the same part: it counts once, as its earliest unlock says.
  const openedBy = new Map<string, UnlockSource>();
  const oldestFirst = [...unlocks].sort((a, b) => compareText(a.unlockedAt, b.unlockedAt) || compareText(a.id, b.id));
  for (const { partId, source } of oldestFirst) if (!openedBy.has(partId)) openedBy.set(partId, source);

  // Until the learner has chosen where to start (free picks, or the placement test), the first part of each suggested
  // group is open, so there is something to learn. A key does not choose, so spending one closes none of these. Once
  // they choose, these stay open only for a learner who studied before choosing (one who finished onboarding before the
  // chooser existed), so a free pick never closes what they were studying.
  const chosenAt = oldestFirst.find(({ source }) => source !== 'key')?.unlockedAt ?? null;
  const chosen = chosenAt !== null;
  const studiedFirst = firstAnsweredAt !== null && chosenAt !== null && firstAnsweredAt < chosenAt;
  const suggestedPartIds = new Set(
    chosen && !studiedFirst
      ? []
      : groups.flatMap((group) => {
          const first = group.parts[0]?.id;
          return group.suggested && first !== undefined && !openedBy.has(first) ? [first] : [];
        }),
  );
  const isOpen = (id: string) => openedBy.has(id) || suggestedPartIds.has(id);

  const parts = groups.flatMap((group) => group.parts);
  const open = parts.filter((part) => isOpen(part.id));
  const progress = new Map(
    open.map((part) => [
      part.id,
      {
        done: part.wordIds.filter((id) => learned.has(id)).length,
        needed: wordsToFinish(part.wordIds.length),
        waiting: part.wordIds.filter((id) => waiting.has(id)).length,
      },
    ]),
  );
  const finished = [...progress].flatMap(([id, { done, needed }]) => (done >= needed ? [id] : []));
  const opened = (source: UnlockSource) => open.filter((part) => openedBy.get(part.id) === source).length;
  const locked = parts.length - open.length;
  const firstOfEachGroup = (wanted: (id: string) => boolean, from = groups) =>
    from.flatMap((group) => group.parts.find((part) => wanted(part.id))?.id ?? []);
  const notPicked = groups.filter((group) => !group.parts.some((part) => openedBy.get(part.id) === 'starter'));
  const pickablePartIds = firstOfEachGroup((id) => !openedBy.has(id), notPicked);

  // No spare keys: never more than there are parts left to open.
  const keys = Math.max(0, Math.min(finished.length - opened('key'), locked));

  return {
    openPartIds: new Set(progress.keys()),
    progress,
    finishedPartIds: new Set(finished),
    nextPartIds: firstOfEachGroup((id) => !isOpen(id)),
    pickablePartIds,
    freePicks: Math.max(0, Math.min(FREE_PICKS - opened('starter'), pickablePartIds.length)),
    picked: opened('starter') > 0,
    placedPartIds: new Set(open.flatMap((part) => (openedBy.get(part.id) === 'placement' ? [part.id] : []))),
    keys,
    canEarnKey: keys < locked,
  };
}

/**
 * The parts the free picks open for these groups, in the order chosen: the next part still free to pick in each, as many
 * as there are free picks. A group with nothing left to pick, or unknown, opens none.
 */
export function starterPartIds(groups: readonly GroupParts[], state: KeyState, groupIds: readonly string[]): string[] {
  const pickable = new Set(state.pickablePartIds);
  return groupIds
    .flatMap((groupId) => groups.find((group) => group.id === groupId)?.parts.find((part) => pickable.has(part.id))?.id ?? [])
    .slice(0, state.freePicks);
}

/** A part the learner can open now, and what opening it spends: a free pick (`starter`) or a key. */
export interface OpenablePart {
  partId: string;
  source: 'starter' | 'key';
}

/**
 * What can be opened now, in the pack's order: the next part of each group, with a free pick while one is left and the
 * part can be picked (`pickablePartIds`), else with a key. A group whose next part neither can open is left out.
 */
export function openableParts(state: KeyState): OpenablePart[] {
  const pickable = new Set(state.pickablePartIds);
  return state.nextPartIds.flatMap((partId): OpenablePart[] => {
    if (state.freePicks > 0 && pickable.has(partId)) return [{ partId, source: 'starter' }];
    return state.keys > 0 ? [{ partId, source: 'key' }] : [];
  });
}

/** The free picks something can still use: never more than the parts a free pick can open now. */
export const usableFreePicks = (state: KeyState): number =>
  Math.min(state.freePicks, openableParts(state).filter(({ source }) => source === 'starter').length);

/**
 * The one openable part marked "Recomendado" (design/DESIGN.md §9), or null when nothing can be opened. A free pick
 * comes before a key, since it costs nothing that could open a later part. Among those, the next part of a group whose
 * open parts are all finished (the learner is done with what they had there), else the first part of a group not
 * started, else the first in the pack's order. It only marks a choice; every other one stays as open to pick.
 */
export function recommendedPart(groups: readonly GroupParts[], state: KeyState): OpenablePart | null {
  const openable = openableParts(state);
  const free = openable.filter(({ source }) => source === 'starter');
  const candidates = free.length > 0 ? free : openable;
  const groupOf = (partId: string) => groups.find((group) => group.parts.some((part) => part.id === partId));
  const openIn = (partId: string) =>
    (groupOf(partId)?.parts ?? []).filter((part) => state.openPartIds.has(part.id)).map((part) => part.id);
  const caughtUp = candidates.find(({ partId }) => {
    const open = openIn(partId);
    return open.length > 0 && open.every((id) => state.finishedPartIds.has(id));
  });
  return caughtUp ?? candidates.find(({ partId }) => openIn(partId).length === 0) ?? candidates[0] ?? null;
}

/**
 * Whether the learner may open this part this way now. Never `placement`: the test opens its parts all at once
 * (`savePlacementResult`).
 */
export function canOpen(state: KeyState, partId: string, source: UnlockSource): boolean {
  if (source === 'key') return state.keys > 0 && state.nextPartIds.includes(partId);
  return source === 'starter' && state.freePicks > 0 && state.pickablePartIds.includes(partId);
}

/**
 * The parts of every group in teaching order: every group's first part, the groups the pack suggests first and then the
 * pack's order, then the second parts, and so on. The path and the placement test go through them in this order.
 */
export function partsInTeachingOrder(groups: readonly GroupParts[]): { id: string; wordIds: readonly string[] }[] {
  const ordered = [...groups.filter((group) => group.suggested), ...groups.filter((group) => !group.suggested)];
  const longest = Math.max(0, ...ordered.map((group) => group.parts.length));
  return Array.from({ length: longest }, (_, number) => ordered.flatMap((group) => group.parts[number] ?? [])).flat();
}
