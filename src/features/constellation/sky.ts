// The sky of design/DESIGN.md §9 as data for the screens: the pack's chapters, each with its stars and lines.

import { constellationLines, currentChapter, layoutStars } from '@/core/constellation';
import type { StoredChapter, WordGroup } from '@/data/word-repository';
import type { SkyStar } from '@/ui/constellation';

import type { WordEntry } from '../vocabulary/word-entries';

export interface SkyChapter {
  id: string;
  /** The pack's chapter: a topic at one level, for example "Casa y comida 1" (in the learner's language). */
  title: string;
  /** The words of this chapter with their states, in the order they are taught. */
  entries: WordEntry[];
  stars: SkyStar[];
  /** Joins the words learned, in the order they were first learned. */
  lines: [string, string][];
  /** The group the chapter's words belong to, or null in a pack without groups. */
  group: WordGroup | null;
}

export interface Sky {
  chapters: SkyChapter[];
  /** The chapter the learner is working on (design/DESIGN.md §9). */
  current: number;
}

/** How many stars of a chapter are lit: the words the learner has started. */
export const litCount = (chapter: SkyChapter): number => chapter.entries.filter((entry) => entry.state !== 'new').length;

/** What says which chapter the learner is working on, when it is not simply the latest word answered. */
export interface WorkingOn {
  /** The words that count, in the order they were first answered. */
  taught: readonly string[];
  /** Where teaching starts, or null without a placement. */
  startChapterId: string | null;
}

/**
 * `entries` are the words in teaching order, `chapters` the pack's chapters in teaching order and `learned` the word ids
 * in the order they were first answered (`learningOrder`). A chapter none of whose words is installed has no sky; a
 * word with no chapter (installed before packs had chapters) is in none.
 */
export function buildSky(
  entries: readonly WordEntry[],
  learned: readonly string[],
  chapters: readonly StoredChapter[],
  working: WorkingOn = { taught: learned, startChapterId: null },
  chapterGroups: ReadonlyMap<string, WordGroup> = new Map(),
): Sky {
  const byChapter = new Map<string, WordEntry[]>();
  for (const entry of entries) {
    const { chapterId } = entry.word;
    if (chapterId === null) continue;
    const group = byChapter.get(chapterId);
    if (group === undefined) byChapter.set(chapterId, [entry]);
    else group.push(entry);
  }
  const groups = chapters.flatMap(({ id, title }) => {
    const group = byChapter.get(id);
    return group === undefined ? [] : [{ id, title, group }];
  });

  const skyChapters = groups.map(({ id, title, group }): SkyChapter => {
    const points = layoutStars(group.map(({ word }) => word.id));
    const ids = new Set(group.map(({ word }) => word.id));
    return {
      id,
      title,
      entries: group,
      stars: group.map(({ word, state, due }, index): SkyStar => {
        const { x, y } = points[index] ?? { x: 0.5, y: 0.5 };
        return { id: word.id, x, y, state, due };
      }),
      lines: constellationLines(learned.filter((wordId) => ids.has(wordId))),
      group: chapterGroups.get(id) ?? null,
    };
  });
  const start = groups.findIndex(({ id }) => id === working.startChapterId);
  const current = currentChapter(
    groups.map(({ group }) => group.map(({ word }) => word.id)),
    working.taught,
    Math.max(0, start),
  );
  return { chapters: skyChapters, current };
}
