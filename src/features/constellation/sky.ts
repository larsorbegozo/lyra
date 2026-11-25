// The sky of design/DESIGN.md §9 as data for the screens: the pack split into chapters, each with its stars and lines.

import { constellationLines, currentChapter, layoutStars, splitChapters, starLevel } from '@/core/constellation';
import type { SkyStar } from '@/ui/constellation';

import type { WordEntry } from '../vocabulary/word-entries';

export interface SkyChapter {
  /** The words of this chapter with their states, in pack order. */
  entries: WordEntry[];
  stars: SkyStar[];
  /** Joins the words learned, in the order they were first learned. */
  lines: [string, string][];
}

export interface Sky {
  chapters: SkyChapter[];
  /** The chapter the learner is working on (design/DESIGN.md §9). */
  current: number;
}

/** `learned` are the word ids in the order they were first answered (`learningOrder`). */
export function buildSky(entries: readonly WordEntry[], learned: readonly string[]): Sky {
  const groups = splitChapters(entries);
  const chapters = groups.map((group) => {
    const points = layoutStars(group.map(({ word }) => word.id));
    const ids = new Set(group.map(({ word }) => word.id));
    return {
      entries: group,
      stars: group.map(({ word, state, due }, index): SkyStar => {
        const { x, y } = points[index] ?? { x: 0.5, y: 0.5 };
        return { id: word.id, x, y, level: starLevel(state, due), due: due && state !== 'new' };
      }),
      lines: constellationLines(learned.filter((wordId) => ids.has(wordId))),
    };
  });
  const current = currentChapter(
    groups.map((group) => group.map(({ word }) => word.id)),
    learned,
  );
  return { chapters, current };
}
