// What Palabras shows (design/DESIGN.md §14, Learn): a row per group, and the words a search or a filter may list.
// A word of a closed part is never listed unless the learner has already studied it: it is still reviewed.

import { listCards } from '@/data/review-repository';
import { loadCheckWordIds } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords } from '@/data/word-repository';

import { loadInstalledPacks } from '../constellation/load-installed-packs';
import type { InstalledPack } from '../constellation/load-installed-packs';
import { buildEntries } from './word-entries';
import type { WordEntry } from './word-entries';

export interface GroupTile {
  id: string;
  /** In the learner's language. */
  title: string;
  /** Keys of the group's look, as its pack names them. */
  color: string | null;
  icon: string | null;
  /** One per part, in order: whether it is open. */
  parts: boolean[];
  /** A part is open, or a word was studied before parts existed: the tile shows its color and counts. */
  started: boolean;
  /** Words the learner has learned here (past New: they were taught), out of every word of the group. */
  learned: number;
  total: number;
}

export interface Palabras {
  /** Every word, in teaching order. */
  entries: WordEntry[];
  /** The ids of the words of closed parts never studied: no list shows them. */
  closed: ReadonlySet<string>;
  /** The group title of each word that has a group. */
  groupOf: ReadonlyMap<string, string>;
  /** In the packs' order. Empty when no pack has groups. */
  tiles: GroupTile[];
  /** Words learned in every installed pack (right on two different days, as for keys): it never goes down. */
  learned: number;
  /** Every word of every group, closed parts included: what `learned` is a share of. */
  total: number;
}

/** The share of `total` that is `learned`, rounded down to whole percents, so it reads 100% only when every word is learned. */
export function learnedShare(learned: number, total: number): number {
  return total > 0 ? Math.floor((Math.min(learned, total) * 100) / total) / 100 : 0;
}

export function buildPalabras(entries: WordEntry[], packs: readonly InstalledPack[]): Palabras {
  const studied = new Set(entries.filter((entry) => entry.state !== 'new').map((entry) => entry.word.id));
  const closed = new Set<string>();
  const groupOf = new Map<string, string>();
  const tiles = packs.flatMap(({ groups, state }) => {
    return groups.map((group): GroupTile => {
      const wordIds = group.parts.flatMap((part) => part.wordIds);
      for (const part of group.parts) {
        if (!state.openPartIds.has(part.id)) for (const id of part.wordIds) if (!studied.has(id)) closed.add(id);
      }
      for (const id of wordIds) groupOf.set(id, group.title);
      const parts = group.parts.map((part) => state.openPartIds.has(part.id));
      const learnedCount = wordIds.filter((id) => studied.has(id)).length;
      return {
        id: group.id,
        title: group.title,
        color: group.color,
        icon: group.icon,
        parts,
        started: parts.some(Boolean) || wordIds.some((id) => studied.has(id)),
        learned: learnedCount,
        total: wordIds.length,
      };
    });
  });
  const learned = new Set(packs.flatMap((pack) => [...pack.learned])).size;
  const total = tiles.reduce((sum, tile) => sum + tile.total, 0);
  return { entries, closed, groupOf, tiles, learned, total };
}

/** Palabras as the database has it right now. */
export async function loadPalabras(db: SqlDatabase, now: Date): Promise<Palabras> {
  const [words, cards, checks, packs] = await Promise.all([
    listAllWords(db),
    listCards(db),
    loadCheckWordIds(db),
    loadInstalledPacks(db),
  ]);
  return buildPalabras(buildEntries(words, cards, now, checks), packs);
}
