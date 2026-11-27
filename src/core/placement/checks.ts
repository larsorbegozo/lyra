// What a placement does to the words not studied yet (design/DESIGN.md §14, "Prueba de nivel"). The words in chapters
// before the start point are not known and not new either: each is checked once, a question with no card before it. A
// check is then an ordinary first answer; nothing here rates or schedules.

/** A chapter's remaining checks are dropped once this many of its words were checked… */
export const CHECKS_BEFORE_JUDGING = 8;
/** …and fewer than this share of them were right: the test placed the learner too high there, so it is taught instead. */
export const CHECKS_PASS_SHARE = 0.6;

export const failedChecks = (answered: number, right: number): boolean =>
  answered >= CHECKS_BEFORE_JUDGING && right / answered < CHECKS_PASS_SHARE;

/** A word never answered, with where it is taught. */
export interface UnansweredWord {
  wordId: string;
  /** Null for a word installed before packs had chapters; it is never before a start point. */
  chapterId: string | null;
  /** The chapter's place in its pack's teaching order. */
  chapterPosition: number | null;
  /** Whether its chapter comes before the one teaching starts at. */
  beforeStart: boolean;
}

export interface SplitWords {
  /** Words to check, from the chapter just before the start point downwards, each chapter in teaching order. */
  checkWordIds: string[];
  /** Words to teach, in teaching order. */
  newWords: { wordId: string; chapterId: string | null }[];
}

/**
 * Splits the words never answered, given in teaching order, into those to check and those to teach. A word before the
 * start point is checked, unless its chapter's checks failed (`failedChapterIds`): then it is taught like any new word,
 * and being earlier in the teaching order it comes before the words from the start point on.
 */
export function splitByPlacement(words: readonly UnansweredWord[], failedChapterIds: ReadonlySet<string>): SplitWords {
  const isCheck = (word: UnansweredWord) =>
    word.beforeStart && word.chapterId !== null && !failedChapterIds.has(word.chapterId);
  return {
    // The sort is stable, so words of one chapter keep their order.
    checkWordIds: words
      .filter(isCheck)
      .sort((a, b) => (b.chapterPosition ?? 0) - (a.chapterPosition ?? 0))
      .map((word) => word.wordId),
    newWords: words.filter((word) => !isCheck(word)).map(({ wordId, chapterId }) => ({ wordId, chapterId })),
  };
}
