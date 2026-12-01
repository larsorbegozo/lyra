// What Palabras shows (design/DESIGN.md §14, Learn): a tile per group, and the words a search or a filter may list.
// A word of a closed part is never listed unless the learner has already studied it: it is still reviewed.

import { openableParts } from '@/core/keys';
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
  /** Learned words, out of every word of the group. */
  learned: number;
  total: number;
  due: number;
  /** A key or a free pick can open a part of it now. */
  openable: boolean;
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
}

export function buildPalabras(entries: WordEntry[], packs: readonly InstalledPack[]): Palabras {
  const due = new Set(entries.filter((entry) => entry.due).map((entry) => entry.word.id));
  const studied = new Set(entries.filter((entry) => entry.state !== 'new').map((entry) => entry.word.id));
  const closed = new Set<string>();
  const groupOf = new Map<string, string>();
  const tiles = packs.flatMap(({ groups, state, learned }) => {
    const openable = new Set(openableParts(state).map(({ partId }) => partId));
    return groups.map((group): GroupTile => {
      const wordIds = group.parts.flatMap((part) => part.wordIds);
      for (const part of group.parts) {
        if (!state.openPartIds.has(part.id)) for (const id of part.wordIds) if (!studied.has(id)) closed.add(id);
      }
      for (const id of wordIds) groupOf.set(id, group.title);
      return {
        id: group.id,
        title: group.title,
        color: group.color,
        icon: group.icon,
        parts: group.parts.map((part) => state.openPartIds.has(part.id)),
        started: group.parts.some((part) => state.openPartIds.has(part.id)) || wordIds.some((id) => studied.has(id)),
        learned: wordIds.filter((id) => learned.has(id)).length,
        total: wordIds.length,
        due: wordIds.filter((id) => due.has(id)).length,
        openable: group.parts.some((part) => openable.has(part.id)),
      };
    });
  });
  return { entries, closed, groupOf, tiles };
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
