// What the placement test does to the words not studied yet (design/DESIGN.md §14, "Prueba de nivel"). The words of the
// parts it opened are not known and not new either: each is checked once, a question with no card before it. A check is
// then an ordinary first answer; nothing here rates or schedules.

/** A part's remaining checks are dropped once this many of its words were checked… */
export const CHECKS_BEFORE_JUDGING = 8;
/** …and fewer than this share of them were right: the test placed the learner too high there, so it is taught instead. */
export const CHECKS_PASS_SHARE = 0.6;

export const failedChecks = (answered: number, right: number): boolean =>
  answered >= CHECKS_BEFORE_JUDGING && right / answered < CHECKS_PASS_SHARE;

/** A word never answered, with the part that holds it. */
export interface UnansweredWord {
  wordId: string;
  /** Null for a word of a pack without groups; it is never checked. */
  partId: string | null;
  /** The part's place in its pack's teaching order (`partsInTeachingOrder`). */
  partOrder: number;
  /** Whether the placement test opened its part. */
  placed: boolean;
}

export interface SplitWords {
  /** Words to check, from the last part the test opened down to the first, each part in teaching order. */
  checkWordIds: string[];
  /** Words to teach, in the order given. */
  taughtWordIds: string[];
}

/**
 * Splits the words never answered, given in teaching order, into those to check and those to teach. A word of a part the
 * test opened is checked, unless that part's checks failed (`failedPartIds`): then it is taught like any new word.
 */
export function splitByPlacement(words: readonly UnansweredWord[], failedPartIds: ReadonlySet<string>): SplitWords {
  const isCheck = (word: UnansweredWord) => word.placed && word.partId !== null && !failedPartIds.has(word.partId);
  return {
    // The sort is stable, so words of one part keep their order.
    checkWordIds: words
      .filter(isCheck)
      .sort((a, b) => b.partOrder - a.partOrder)
      .map((word) => word.wordId),
    taughtWordIds: words.filter((word) => !isCheck(word)).map((word) => word.wordId),
  };
}
