import { failedChecks, splitByPlacement } from './checks';
import type { UnansweredWord } from './checks';

const word = (wordId: string, part: number, placed: boolean): UnansweredWord => ({
  wordId,
  partId: `p${part}`,
  partOrder: part,
  placed,
});

const ids = ({ checks, taught }: ReturnType<typeof splitByPlacement>) => ({
  checks: checks.map((w) => w.wordId),
  taught: taught.map((w) => w.wordId),
});

const words = [word('a1', 0, true), word('a2', 0, true), word('b1', 1, true), word('b2', 1, true), word('c1', 2, false)];

describe('splitByPlacement', () => {
  it('checks the words of the parts the test opened, the last part first, and teaches the rest', () => {
    expect(ids(splitByPlacement(words, new Set()))).toEqual({ checks: ['b1', 'b2', 'a1', 'a2'], taught: ['c1'] });
  });

  it('teaches a part whose checks failed', () => {
    expect(ids(splitByPlacement(words, new Set(['p1'])))).toEqual({ checks: ['a1', 'a2'], taught: ['b1', 'b2', 'c1'] });
  });

  it('never checks a word with no part', () => {
    const loose: UnansweredWord = { wordId: 'x', partId: null, partOrder: 0, placed: true };
    expect(splitByPlacement([loose], new Set()).checks).toEqual([]);
  });
});

describe('failedChecks', () => {
  it('judges a part only once enough of it was checked', () => {
    expect(failedChecks(7, 0)).toBe(false);
    expect(failedChecks(8, 4)).toBe(true);
    expect(failedChecks(10, 6)).toBe(false);
  });
});
