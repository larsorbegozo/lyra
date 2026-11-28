// The language sky of design/DESIGN.md §9 as data: one star per group, grown by the share of its words learned.

import type { GroupParts, KeyState } from '@/core/keys';
import type { Point } from '@/core/constellation';

/** How far a group has come, from its share of learned words. Each step has its own shape and size (§15). */
export type GroupStage = 'closed' | 'opened' | 'half' | 'strong' | 'complete';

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
}

/** The stage of every group, from the pack's parts, the key state and the learned words. */
export function skyGroups(
  titles: ReadonlyMap<string, string>,
  parts: readonly GroupParts[],
  state: Pick<KeyState, 'openPartIds'>,
  learned: ReadonlySet<string>,
): SkyGroup[] {
  return parts.flatMap(({ id, parts: groupParts }) => {
    const title = titles.get(id);
    if (title === undefined) return [];
    const wordIds = groupParts.flatMap((part) => part.wordIds);
    const opened = groupParts.some((part) => state.openPartIds.has(part.id));
    return [
      {
        id,
        title,
        stage: groupStage(wordIds.filter((wordId) => learned.has(wordId)).length, wordIds.length, opened),
      },
    ];
  });
}

/** Where the sky's stars go: a grid kept loose by a seeded nudge, so it reads as a sky and not a table. */
export const SKY_COLUMNS = 3;

/** Fewer, wider cells as the system's text grows, so a group's name is never split inside a word. */
export const columnsFor = (fontScale: number): number => (fontScale > 2 ? 1 : fontScale > 1.3 ? 2 : SKY_COLUMNS);
/** The most a star is moved off its cell's middle, as a share of the cell. */
const NUDGE = 0.12;

/** A point for each of `count` stars, 0 to 1 across their own cell; the cell of star `i` is `cellOf(i)`. */
export function nudges(count: number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    // A cheap deterministic spread: the same count always gives the same sky, and it needs no random source.
    const a = Math.sin((i + 1) * 12.9898) * 43758.5453;
    const b = Math.sin((i + 1) * 78.233) * 12345.6789;
    return {
      x: (a - Math.floor(a) - 0.5) * 2 * NUDGE,
      y: (b - Math.floor(b) - 0.5) * 2 * NUDGE,
    };
  });
}

export const cellOf = (index: number, columns: number): { column: number; row: number } => ({
  column: index % columns,
  row: Math.floor(index / columns),
});
