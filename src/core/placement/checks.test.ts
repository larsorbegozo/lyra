import { failedChecks, splitByPlacement } from './checks';
import type { UnansweredWord } from './checks';

const word = (wordId: string, chapter: number, beforeStart: boolean): UnansweredWord => ({
  wordId,
  chapterId: `c${chapter}`,
  chapterPosition: chapter,
  beforeStart,
});

const words = [word('a1', 0, true), word('a2', 0, true), word('b1', 1, true), word('b2', 1, true), word('c1', 2, false)];

describe('splitByPlacement', () => {
  it('checks the words before the start point, nearest chapter first, and teaches the rest', () => {
    expect(splitByPlacement(words, new Set())).toEqual({
      checkWordIds: ['b1', 'b2', 'a1', 'a2'],
      newWords: [{ wordId: 'c1', chapterId: 'c2' }],
    });
  });

  it('teaches a chapter whose checks failed, before the words from the start point on', () => {
    const split = splitByPlacement(words, new Set(['c1']));
    expect(split.checkWordIds).toEqual(['a1', 'a2']);
    expect(split.newWords.map((w) => w.wordId)).toEqual(['b1', 'b2', 'c1']);
  });

  it('checks nothing without a placement, and never a word with no chapter', () => {
    const loose: UnansweredWord = { wordId: 'x', chapterId: null, chapterPosition: null, beforeStart: true };
    expect(splitByPlacement([loose, word('c1', 2, false)], new Set()).checkWordIds).toEqual([]);
  });
});

describe('failedChecks', () => {
  it('judges a chapter only after 8 checks, and fails it below 60% right', () => {
    expect(failedChecks(7, 0)).toBe(false);
    expect(failedChecks(8, 4)).toBe(true);
    expect(failedChecks(8, 5)).toBe(false);
    expect(failedChecks(10, 6)).toBe(false);
    expect(failedChecks(10, 5)).toBe(true);
  });
});
