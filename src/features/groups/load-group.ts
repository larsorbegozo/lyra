// What the "inside a group" screen shows (design/DESIGN.md §9): the group's parts, each with its stars, how far it is
// from earning a key, and the part a key could open now.

import { STRIP_ASPECT, clusterLines, layoutStrip } from '@/core/constellation';
import { openableParts } from '@/core/keys';
import type { OpenablePart, PartProgress } from '@/core/keys';
import { loadPackKeys } from '@/data/part-unlock-repository';
import { listCards } from '@/data/review-repository';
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
  /** Joins the words of each small constellation whose words are all known. Empty while closed. */
  lines: [string, string][];
  /** How many stars are lit: the words started. */
  lit: number;
  /** How far an open part is toward its key, or null when it is closed, finished or can earn none. */
  toKey: PartProgress | null;
  finished: boolean;
}

export interface Group {
  title: string;
  /** Keys of the group's look, as its pack names them. */
  color: string | null;
  icon: string | null;
  /** A part is open or a word was studied: it takes its color, as its tile in Palabras does. */
  started: boolean;
  packId: string;
  packVersion: number;
  parts: GroupPart[];
  /** The part being studied: the first open one not finished, else the last open one, else the first. */
  studying: number;
  /**
   * The part that can be opened now, as an index into `parts`, and what opening it spends (a key, or a free pick for a
   * learner who has one); null when nothing here can be opened.
   */
  openable: { index: number; source: OpenablePart['source'] } | null;
}

/** The group as it is in the database right now, or null when no installed pack has it. */
export async function loadGroup(db: SqlDatabase, groupId: string, now: Date): Promise<Group | null> {
  const info = await getWordGroup(db, groupId);
  if (info === null) return null;
  const [{ groups, state }, cards, checks] = await Promise.all([
    loadPackKeys(db, info.packId),
    listCards(db),
    loadCheckWordIds(db),
  ]);
  const group = groups.find((candidate) => candidate.id === groupId);
  if (group === undefined) return null;
  const words = await getWords(db, group.parts.flatMap((part) => part.wordIds));
  const parts = group.parts.map(({ id, wordIds }): GroupPart => {
    const open = state.openPartIds.has(id);
    const progress = state.progress.get(id);
    const finished = state.finishedPartIds.has(id);
    const entries = buildEntries(
      wordIds.flatMap((wordId) => words.get(wordId) ?? []),
      cards,
      now,
      checks,
    );
    // The same places whether the part is open or closed, so opening it lights the dots where they were.
    const clusters = layoutStrip(entries.map(({ word }) => word.id));
    const places = new Map(clusters.flat().map((place) => [place.id, place]));
    const stars = entries.map(({ word, state, due }): SkyStar => ({
      id: word.id,
      x: places.get(word.id)?.x ?? 0.5,
      y: places.get(word.id)?.y ?? 0.5,
      state,
      due,
    }));
    const known = new Set(entries.filter(({ state }) => state === 'familiar' || state === 'mastered').map(({ word }) => word.id));
    return {
      id,
      open,
      entries: open ? entries : [],
      stars,
      lines: open ? clusterLines(clusters, known, STRIP_ASPECT) : [],
      lit: entries.filter((entry) => entry.state !== 'new').length,
      toKey: progress !== undefined && !finished && state.canEarnKey ? progress : null,
      finished,
    };
  });

  const unfinished = parts.findIndex((part) => part.open && !part.finished);
  const lastOpen = parts.map((part) => part.open).lastIndexOf(true);
  const next = openableParts(state).find(({ partId }) => parts.some((part) => part.id === partId));
  const nextIndex = parts.findIndex((part) => part.id === next?.partId);
  return {
    title: info.title,
    color: group.color,
    icon: group.icon,
    started: parts.some((part) => part.open || part.lit > 0),
    packId: info.packId,
    packVersion: info.packVersion,
    parts,
    studying: unfinished >= 0 ? unfinished : Math.max(0, lastOpen),
    openable: next === undefined ? null : { index: nextIndex, source: next.source },
  };
}
