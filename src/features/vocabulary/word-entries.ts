// The word list of design/DESIGN.md §14 (Learn) as plain data: each word with its state, found by search.
// Free of React so every rule is unit-tested.

import { isDue, wordState } from '@/core/learning';
import type { CardState, WordState } from '@/core/learning';
import type { StoredWord } from '@/data/word-repository';
import { shownTerm } from './word-text';

export interface WordEntry {
  word: StoredWord;
  state: WordState;
  /** Whether a review is waiting. Only words that were studied can be due. */
  due: boolean;
  /** Never answered and before the learner's start point: still to be checked. */
  toCheck: boolean;
}

export function buildEntries(
  words: readonly StoredWord[],
  cards: ReadonlyMap<string, CardState>,
  now: Date,
  checks: ReadonlySet<string> = new Set(),
): WordEntry[] {
  return words.map((word) => {
    const card = cards.get(word.id) ?? null;
    return { word, state: wordState(card), due: isDue(card, now), toCheck: card === null && checks.has(word.id) };
  });
}

/** Lowercase without accents, so "cafe" finds "café" and "Año" finds "año". */
export const searchKey = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

/** The entries whose term or any translation contains the search text, in their original order. */
export function searchEntries(entries: readonly WordEntry[], search: string): WordEntry[] {
  const needle = searchKey(search.trim());
  if (needle === '') return [...entries];
  return entries.filter(({ word }) => [shownTerm(word), ...word.translations].some((text) => searchKey(text).includes(needle)));
}

/** The ids of the words known well enough to count: Familiar or better. */
export const knownWordIds = (entries: readonly WordEntry[]): Set<string> =>
  new Set(entries.filter(({ state }) => state === 'familiar' || state === 'mastered').map(({ word }) => word.id));
