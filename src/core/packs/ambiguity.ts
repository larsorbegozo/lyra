import type { PackWord } from './types';

export interface AmbiguousWord {
  id: string;
  /** What it shares with another word, for example `translation "mañana"`. Only the first match is reported. */
  reason: string;
}

/**
 * The words a learner could mistake for another word of the same pack: they share a term (`right`, correct vs the
 * side) or a translation (`mañana`, morning vs tomorrow). A text game shows the word's `hint` for these; an image game
 * needs no hint. Matching ignores case and surrounding spaces. Pure and cheap, so a game can call it when it loads a pack.
 */
export function findAmbiguousWords(words: readonly PackWord[]): AmbiguousWord[] {
  const sharing = new Map<string, PackWord[]>();
  const add = (key: string, word: PackWord) => sharing.set(key, [...(sharing.get(key) ?? []), word]);
  for (const word of words) {
    add(`term "${word.term.trim().toLowerCase()}"`, word);
    for (const translation of new Set(word.translations.map((t) => t.trim().toLowerCase()))) {
      add(`translation "${translation}"`, word);
    }
  }
  const found = new Map<string, AmbiguousWord>();
  for (const [reason, group] of sharing) {
    if (group.length < 2) continue;
    for (const { id } of group) if (!found.has(id)) found.set(id, { id, reason: `shares ${reason} with another word` });
  }
  return words.flatMap((word) => found.get(word.id) ?? []);
}
