// What the "inside a group" screen shows (design/DESIGN.md §9): the group's parts, each with its stars, how far it is
// from earning a key, and the part a key could open now.

import { constellationLines, layoutStars, learningOrder } from '@/core/constellation';
import { wordsToFinish } from '@/core/keys';
import { loadGroupParts, loadKeyState, loadLearnedWordIds } from '@/data/part-unlock-repository';
import { listCards, listReviewEvents } from '@/data/review-repository';
import { loadCheckWordIds } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { getWordGroup, getWords } from '@/data/word-repository';
import type { SkyStar } from '@/ui/constellation';

import { buildEntries } from '../vocabulary/word-entries';
import type { WordEntry } from '../vocabulary/word-entries';

export interface GroupPart {
  /** The part's row id, what an unlock names. */
  id: string;
  open: boolean;
  /** The words with their states, in the order they are taught. Empty while closed, so no name can be shown. */
  entries: WordEntry[];
  stars: SkyStar[];
  /** Joins the words learned, in the order they were first learned. Empty while closed. */
  lines: [string, string][];
  /** How many stars are lit: the words started. */
  lit: number;
  /** What an open part still has to do for its key, or null when it is closed or can earn none. */
  toKey: { done: number; total: number } | null;
  finished: boolean;
}

export interface Group {
  title: string;
  packId: string;
  packVersion: number;
  parts: GroupPart[];
  /** The part being studied: the first open one not finished, else the last open one, else the first. */
  studying: number;
  /** The part a key can open now, as an index into `parts`, or null with no key or nothing left to open here. */
  openable: number | null;
}

/** The group as it is in the database right now, or null when no installed pack has it. */
export async function loadGroup(db: SqlDatabase, groupId: string, now: Date): Promise<Group | null> {
  const info = await getWordGroup(db, groupId);
  if (info === null) return null;
  const [groups, state, learned, cards, events, checks] = await Promise.all([
    loadGroupParts(db, info.packId),
    loadKeyState(db, info.packId),
    loadLearnedWordIds(db, info.packId),
    listCards(db),
    listReviewEvents(db),
    loadCheckWordIds(db),
  ]);
  const group = groups.find((candidate) => candidate.id === groupId);
  if (group === undefined) return null;
  const words = await getWords(db, group.parts.flatMap((part) => part.wordIds));
  const order = learningOrder(events);
  // No spare keys: once the learner holds a key for every closed part, finishing one more earns none.
  const keysToEarn = state.keys < state.lockedParts;

  const parts = group.parts.map(({ id, wordIds }): GroupPart => {
    const open = state.openPartIds.has(id);
    const finished = state.finishedPartIds.has(id);
    const entries = buildEntries(
      wordIds.flatMap((wordId) => words.get(wordId) ?? []),
      cards,
      now,
      checks,
    );
    // The same places whether the part is open or closed, so opening it lights the dots where they were.
    const points = layoutStars(entries.map(({ word }) => word.id));
    const stars = entries.map(({ word, state: wordState, due }, index): SkyStar => {
      const { x, y } = points[index] ?? { x: 0.5, y: 0.5 };
      return { id: word.id, x, y, state: wordState, due };
    });
    const ids = new Set(wordIds);
    return {
      id,
      open,
      entries: open ? entries : [],
      stars,
      lines: open ? constellationLines(order.filter((wordId) => ids.has(wordId))) : [],
      lit: entries.filter((entry) => entry.state !== 'new').length,
      toKey:
        open && !finished && keysToEarn
          ? { done: wordIds.filter((wordId) => learned.has(wordId)).length, total: wordsToFinish(wordIds.length) }
          : null,
      finished,
    };
  });

  const unfinished = parts.findIndex((part) => part.open && !part.finished);
  const lastOpen = parts.map((part) => part.open).lastIndexOf(true);
  const next = parts.findIndex((part) => state.nextPartIds.includes(part.id));
  return {
    title: info.title,
    packId: info.packId,
    packVersion: info.packVersion,
    parts,
    studying: unfinished >= 0 ? unfinished : Math.max(0, lastOpen),
    openable: state.keys > 0 && next >= 0 ? next : null,
  };
}
