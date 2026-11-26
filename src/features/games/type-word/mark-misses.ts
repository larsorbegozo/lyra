import { sameSpelling } from './answer-check';

export interface Segment {
  text: string;
  /** Letters of the word the learner left out or got wrong. */
  missed: boolean;
}

/**
 * The word split by what the learner's answer got right: its letters that are not part of the longest run, in order,
 * shared with what they typed are marked.
 */
export function markMisses(term: string, typed: string, language: string): Segment[] {
  const letters = Array.from(term.normalize('NFC'));
  const wanted = letters.map((letter) => sameSpelling(letter).toLocaleLowerCase(language));
  const given = Array.from(sameSpelling(typed).toLocaleLowerCase(language));
  // shared[i][j]: how many letters wanted[i..] and given[j..] have in common, in order.
  const shared = Array.from({ length: wanted.length + 1 }, () => new Array<number>(given.length + 1).fill(0));
  const at = (i: number, j: number): number => shared[i]?.[j] ?? 0;
  for (let i = wanted.length - 1; i >= 0; i -= 1) {
    for (let j = given.length - 1; j >= 0; j -= 1) {
      const row = shared[i];
      if (row) row[j] = wanted[i] === given[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }

  const segments: Segment[] = [];
  let j = 0;
  letters.forEach((letter, i) => {
    while (j < given.length && wanted[i] !== given[j] && at(i, j + 1) >= at(i + 1, j)) j += 1;
    const missed = wanted[i] !== given[j];
    if (!missed) j += 1;
    const last = segments[segments.length - 1];
    if (last && last.missed === missed) last.text += letter;
    else segments.push({ text: letter, missed });
  });
  return segments;
}
