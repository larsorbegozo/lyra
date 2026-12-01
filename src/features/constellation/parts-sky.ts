// The open parts as constellations (design/DESIGN.md §9), for the screens that show the part being studied: Home's sky
// card and the session results.

import type { PartProgress } from '@/core/keys';
import type { WordState } from '@/core/learning';
import type { SkyStar } from '@/ui/constellation';

import type { WordEntry } from '../vocabulary/word-entries';
import { partSky } from './part-sky';

export interface SkyPart {
  /** The part's row id. */
  id: string;
  groupId: string;
  /** The group's title, in the learner's language. */
  groupTitle: string;
  /** Keys of the group's look, as its pack names them. */
  groupColor: string | null;
  groupIcon: string | null;
  /** Its place in the group, from 1. */
  number: number;
  /** Its words with their states, in the order they are taught. */
  entries: WordEntry[];
  stars: SkyStar[];
  /** Joins the words of each small constellation whose words are all known. */
  lines: [string, string][];
  /** How far the part is from earning a key, or null when it is finished or can earn none. */
  toKey: PartProgress | null;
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

export interface PartsSkyInput {
  /** The pack's groups in order, each with its title, look and its parts' word ids in order. */
  groups: readonly {
    id: string;
    title: string;
    color: string | null;
    icon: string | null;
    parts: readonly { id: string; wordIds: readonly string[] }[];
  }[];
  openPartIds: ReadonlySet<string>;
  finishedPartIds: ReadonlySet<string>;
  /** How far each open part is from its key; a part that is finished or can earn none is not in it. */
  toKey: ReadonlyMap<string, PartProgress>;
  /** Every installed word with its state. */
  entries: readonly WordEntry[];
  /** Word ids in the order they were first answered, without the answers that say nothing about where the learner is (quick checks). */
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
  toKey,
  entries,
  taught,
  keys,
}: PartsSkyInput): PartsSky {
  const byId = new Map(entries.map((entry) => [entry.word.id, entry]));
  const parts = groups.flatMap((group) =>
    group.parts.flatMap((part, index): SkyPart[] => {
      if (!openPartIds.has(part.id)) return [];
      const partEntries = part.wordIds.flatMap((wordId) => byId.get(wordId) ?? []);
      return [
        {
          id: part.id,
          groupId: group.id,
          groupTitle: group.title,
          groupColor: group.color,
          groupIcon: group.icon,
          number: index + 1,
          entries: partEntries,
          ...partSky(partEntries),
          toKey: toKey.get(part.id) ?? null,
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
