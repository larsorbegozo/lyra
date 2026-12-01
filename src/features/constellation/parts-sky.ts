// The open parts as constellations (design/DESIGN.md §9), for the screens that show the part being studied: Home's sky
// card and the session results.

import { constellationLines, layoutStars } from '@/core/constellation';
import type { WordState } from '@/core/learning';
import type { SkyStar } from '@/ui/constellation';

import type { WordEntry } from '../vocabulary/word-entries';

export interface SkyPart {
  /** The part's row id. */
  id: string;
  groupId: string;
  /** The group's title, in the learner's language. */
  groupTitle: string;
  /** Its place in the group, from 1. */
  number: number;
  /** Its words with their states, in the order they are taught. */
  entries: WordEntry[];
  stars: SkyStar[];
  /** Joins the words learned, in the order they were first learned. */
  lines: [string, string][];
}

export interface PartsSky {
  /** Every open part, group by group in the pack's order. */
  parts: SkyPart[];
  /** The part being studied, as an index into `parts`; -1 when no part is open. */
  current: number;
  /** The state of every installed word, open part or not, so a session's gains count every word it asked. */
  states: ReadonlyMap<string, WordState>;
  /** The keys the learner holds, so the results can tell a key was earned. */
  keys: number;
  /** Keys ever earned (the finished parts), so the results can tell the first one. */
  earned: number;
}

/** How many stars of a part are lit: the words the learner has started. */
export const litStars = (part: Pick<SkyPart, 'entries'>): number =>
  part.entries.filter((entry) => entry.state !== 'new').length;

/**
 * A part's stars on Home and the results, placed by its word ids in teaching order. The group screen lays the same part
 * out in small constellations from left to right instead (`layoutStrip`).
 */
function partStars(entries: readonly WordEntry[]): SkyStar[] {
  const points = layoutStars(entries.map(({ word }) => word.id));
  return entries.map(({ word, state, due }, index): SkyStar => {
    const { x, y } = points[index] ?? { x: 0.5, y: 0.5 };
    return { id: word.id, x, y, state, due };
  });
}

export interface PartsSkyInput {
  /** The pack's groups in order, each with its title and its parts' word ids in order. */
  groups: readonly { id: string; title: string; parts: readonly { id: string; wordIds: readonly string[] }[] }[];
  openPartIds: ReadonlySet<string>;
  finishedPartIds: ReadonlySet<string>;
  /** Every installed word with its state. */
  entries: readonly WordEntry[];
  /** Word ids in the order they were first answered (`learningOrder`). */
  learned: readonly string[];
  /** The same, without the answers that say nothing about where the learner is (quick checks). */
  taught: readonly string[];
  keys: number;
}

/**
 * The open parts and the one being studied: of the open parts not finished, the one holding the word most recently taught,
 * else the first of them; with every open part finished, the last open one.
 */
export function buildPartsSky({
  groups,
  openPartIds,
  finishedPartIds,
  entries,
  learned,
  taught,
  keys,
}: PartsSkyInput): PartsSky {
  const byId = new Map(entries.map((entry) => [entry.word.id, entry]));
  const parts = groups.flatMap((group) =>
    group.parts.flatMap((part, index): SkyPart[] => {
      if (!openPartIds.has(part.id)) return [];
      const partEntries = part.wordIds.flatMap((wordId) => byId.get(wordId) ?? []);
      const ids = new Set(part.wordIds);
      return [
        {
          id: part.id,
          groupId: group.id,
          groupTitle: group.title,
          number: index + 1,
          entries: partEntries,
          stars: partStars(partEntries),
          lines: constellationLines(learned.filter((wordId) => ids.has(wordId))),
        },
      ];
    }),
  );

  const unfinished = parts.flatMap((part, index) => (finishedPartIds.has(part.id) ? [] : [index]));
  const partOfWord = new Map(
    unfinished.flatMap((index) => (parts[index]?.entries ?? []).map(({ word }) => [word.id, index] as const)),
  );
  const latest = [...taught].reverse().find((wordId) => partOfWord.has(wordId));
  const current = latest !== undefined ? (partOfWord.get(latest) ?? -1) : (unfinished[0] ?? parts.length - 1);
  const states = new Map(entries.map(({ word, state }) => [word.id, state]));
  return { parts, current, states, keys, earned: finishedPartIds.size };
}
