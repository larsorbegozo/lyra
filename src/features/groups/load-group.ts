// What the "inside a group" screen shows (design/DESIGN.md §9): the group's parts, each with its stars.

import { listCards } from '@/data/review-repository';
import { listFailedPartIds, loadCheckWordIds, loadPackPath } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { getWordGroup, getWords } from '@/data/word-repository';
import type { SkyStar } from '@/ui/constellation';

import { partSky } from '../constellation/part-sky';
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
  finished: boolean;
  /** The path's next step is in this part. */
  next: boolean;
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
}

/** The group as it is in the database right now, or null when no installed pack has it. */
export async function loadGroup(db: SqlDatabase, groupId: string, now: Date): Promise<Group | null> {
  const info = await getWordGroup(db, groupId);
  if (info === null) return null;
  const [{ groups, state, nodes, done }, cards, checks] = await Promise.all([
    listFailedPartIds(db).then((failed) => loadPackPath(db, info.packId, failed)),
    listCards(db),
    loadCheckWordIds(db),
  ]);
  const group = groups.find((candidate) => candidate.id === groupId);
  if (group === undefined) return null;
  // A review node in between does not change which part the path teaches next.
  const nextStep = nodes.find((node) => node.kind === 'step' && !done.has(node.id));
  const nextPartId = nextStep?.kind === 'step' ? nextStep.partId : null;
  const words = await getWords(db, group.parts.flatMap((part) => part.wordIds));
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
    const { stars, lines } = partSky(entries);
    return {
      id,
      open,
      entries: open ? entries : [],
      stars,
      lines: open ? lines : [],
      lit: entries.filter((entry) => entry.state !== 'new').length,
      finished,
      next: nextPartId === id,
    };
  });

  const unfinished = parts.findIndex((part) => part.open && !part.finished);
  const lastOpen = parts.map((part) => part.open).lastIndexOf(true);
  return {
    title: info.title,
    color: group.color,
    icon: group.icon,
    started: parts.some((part) => part.open || part.lit > 0),
    packId: info.packId,
    packVersion: info.packVersion,
    parts,
    studying: unfinished >= 0 ? unfinished : Math.max(0, lastOpen),
  };
}
