// The language sky of design/DESIGN.md §9 as data: one star per group, grown by the share of its words learned.

import { scatterStars } from '@/core/constellation';
import type { Point } from '@/core/constellation';
import type { KeyState } from '@/core/keys';
import type { GroupStarStage } from '@/ui/group-star';

import type { TitledGroup } from '@/data/part-unlock-repository';

/** How far a group has come, from its share of learned words. Each step has its own shape and size (§15). */
export type GroupStage = GroupStarStage;

/** The share of a group's words learned for the "half" and "strong" stars. */
export const HALF_SHARE = 0.5;
export const STRONG_SHARE = 0.8;

/**
 * `total` words, `learned` of them learned (right on two different days). A group never goes back a stage: learned
 * words stay learned, which is why its star does not dim as a word's does.
 */
export function groupStage(learned: number, total: number, opened: boolean): GroupStage {
  if (total > 0 && learned >= total) return 'complete';
  if (total > 0 && learned >= total * STRONG_SHARE) return 'strong';
  if (total > 0 && learned >= total * HALF_SHARE) return 'half';
  return opened || learned > 0 ? 'opened' : 'closed';
}

export interface SkyGroup {
  id: string;
  /** In the learner's language. */
  title: string;
  stage: GroupStage;
}

export interface LanguageSky {
  /** BCP 47 code of the language the sky teaches. */
  language: string;
  groups: SkyGroup[];
  /** Keys the learner holds; the screen shows them only while there is one. */
  keys: number;
  /** Free picks left that can open something (a learner who never chose where to start has them). */
  freePicks: number;
}

/** The stage of every group, from its parts, the key state and the learned words. */
export function skyGroups(
  groups: readonly TitledGroup[],
  state: Pick<KeyState, 'openPartIds'>,
  learned: ReadonlySet<string>,
): SkyGroup[] {
  return groups.map(({ id, title, parts }) => {
    const wordIds = parts.flatMap((part) => part.wordIds);
    const opened = parts.some((part) => state.openPartIds.has(part.id));
    return {
      id,
      title,
      stage: groupStage(wordIds.filter((wordId) => learned.has(wordId)).length, wordIds.length, opened),
    };
  });
}

/** Where the sky's stars go: a grid kept loose by a seeded nudge, so it reads as a sky and not a table. */
export const SKY_COLUMNS = 3;

/** Fewer, wider cells as the system's text grows, so a group's name is never split inside a word. */
export const columnsFor = (fontScale: number): number => (fontScale > 2 ? 1 : fontScale > 1.3 ? 2 : SKY_COLUMNS);
/** The most a star is moved off its cell's middle, as a share of the cell. */
const NUDGE = 0.12;

/** How far each of `count` stars is moved off its cell's middle, as a share of the cell. The same count, the same sky. */
export const nudges = (count: number): Point[] =>
  scatterStars(count, 'language-sky').map(({ x, y }) => ({
    x: (x - 0.5) * 2 * NUDGE,
    y: (y - 0.5) * 2 * NUDGE,
  }));

export const cellOf = (index: number, columns: number): { column: number; row: number } => ({
  column: index % columns,
  row: Math.floor(index / columns),
});
