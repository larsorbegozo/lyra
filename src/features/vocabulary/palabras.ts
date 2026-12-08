// What Palabras shows (design/DESIGN.md §14, Learn): a card per group on one path, and the words a search or a filter may list.
// A word of a closed part is never listed unless the learner has already studied it: it is still reviewed.

import type { StarLook } from '@/core/constellation';
import { openableParts } from '@/core/keys';
import type { WordState } from '@/core/learning';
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
  /** Every word of the group is learned. Learning is never lost for this count, so neither is this. */
  complete: boolean;
  due: number;
  /** A key or a free pick can open a part of it now. */
  openable: boolean;
  /** Its node on the path, drawn as a word's star at the group's level. */
  star: StarLook;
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

/**
 * How far along the learner is, as the band shows it. Rounded down to whole percents, so it reads 100% only when every
 * word is learned; `underOne` when something is learned but not yet 1%, so it never reads as nothing.
 */
export function bandProgress(learned: number, total: number): { share: number; underOne: boolean; segments: number } {
  const percent = total > 0 ? Math.floor((Math.min(learned, total) * 100) / total) : 0;
  return { share: percent / 100, underOne: percent === 0 && learned > 0, segments: Math.floor(percent / 10) };
}

/**
 * The level of a group's star on the path (design/DESIGN.md §14, Learn), from its words' states now, so it goes down when
 * they are forgotten: Nueva until a word is studied, Aprendiendo once one is, Familiar once half or more are Familiar or
 * better, Dominada once all are Dominada. One step dimmer while any word is due, as a word's star is.
 */
export function groupStar(states: readonly WordState[], due: boolean): StarLook {
  return { state: groupState(states), due };
}

function groupState(states: readonly WordState[]): WordState {
  if (!states.some((state) => state !== 'new')) return 'new';
  if (states.every((state) => state === 'mastered')) return 'mastered';
  const known = states.filter((state) => state === 'familiar' || state === 'mastered').length;
  return known * 2 >= states.length ? 'familiar' : 'learning';
}

export function buildPalabras(entries: WordEntry[], packs: readonly InstalledPack[]): Palabras {
  const due = new Set(entries.filter((entry) => entry.due).map((entry) => entry.word.id));
  const stateOf = new Map(entries.map((entry) => [entry.word.id, entry.state]));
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
      const parts = group.parts.map((part) => state.openPartIds.has(part.id));
      const dueCount = wordIds.filter((id) => due.has(id)).length;
      const learnedCount = wordIds.filter((id) => learned.has(id)).length;
      return {
        id: group.id,
        title: group.title,
        color: group.color,
        icon: group.icon,
        parts,
        started: parts.some(Boolean) || wordIds.some((id) => studied.has(id)),
        learned: learnedCount,
        total: wordIds.length,
        complete: wordIds.length > 0 && learnedCount === wordIds.length,
        due: dueCount,
        openable: group.parts.some((part) => openable.has(part.id)),
        star: groupStar(
          wordIds.map((id) => stateOf.get(id) ?? 'new'),
          dueCount > 0,
        ),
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
