// Which parts of a pack's word groups are open, finished and placed, and how the groups are put in teaching order
// (docs/ARCHITECTURE.md, Word groups and the path). Derived from the unlocks and the learned words; nothing is stored.
// The name is a leftover from the keys this module once counted; `src/core/path` is where the learner's way lives now.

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
  /** The parts the placement test opened: their words are checked rather than taught. */
  placedPartIds: ReadonlySet<string>;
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

/** What the learner's answers in a pack say about its parts. */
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

  // Until the learner has chosen where to start (a `starter` row from before the path, or the placement test), the first
  // part of each suggested group is open, so there is something to learn. A `key` row does not choose, so it closes none
  // of these. Once they choose, these stay open only for a learner who studied before choosing, so choosing never closes
  // what they were studying.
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

  return {
    openPartIds: new Set(progress.keys()),
    progress,
    finishedPartIds: new Set(finished),
    placedPartIds: new Set(open.flatMap((part) => (openedBy.get(part.id) === 'placement' ? [part.id] : []))),
  };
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
