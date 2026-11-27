// The placement test (design/DESIGN.md §14, "Prueba de nivel"; docs/ARCHITECTURE.md, "Placement test"): which word to
// ask next, when to stop, and which chapter teaching starts at. Pure data in, data out. It only reads the pack's teaching
// order, so it works offline and for any language pair; it never rates or schedules a word.
//
// The unknown is `c`, the first chapter (in teaching order) the learner does not know: 0 knows none, the number of
// chapters knows them all. Every answer updates a probability for each `c` (Bayes). The next word comes from where the
// learner is most uncertain, and the start chapter is a cautious reading of the result: when unsure, place lower.

/** A chapter in the pack's teaching order, with its words in their teaching order. */
export interface PlacementChapter {
  id: string;
  wordIds: readonly string[];
}

/** One answer of the test. "No lo sé" is a wrong answer. */
export interface PlacementProbe {
  wordId: string;
  correct: boolean;
  /** How many meanings were shown to pick from; 1 / optionCount is the chance of guessing right. */
  optionCount: number;
}

export type PlacementStep =
  | { done: false; nextWordId: string }
  | {
      done: true;
      /** Index in the teaching order of the chapter teaching starts at; the chapters before it are checked. */
      startChapter: number;
    };

/** The test asks at least this many words before it may stop… */
export const PLACEMENT_MIN_ITEMS = 12;
/** …and never more than this many. */
export const PLACEMENT_MAX_ITEMS = 24;
/** It stops early once this share of the probability lies within PLACEMENT_WINDOW neighbouring chapters. */
export const PLACEMENT_CONFIDENCE = 0.8;
export const PLACEMENT_WINDOW = 3;
/** The start chapter is this quantile of the result: below the middle, so a doubtful learner is placed lower. */
export const PLACEMENT_QUANTILE = 0.25;

/**
 * The chance that a learner whose level is `c` knows a word of chapter `k`: about KNOWN_BELOW well before `c`, about
 * KNOWN_ABOVE well after it, and a soft slope in between (SLOPE per chapter), because nobody knows every word up to a
 * line and none after it. Tuned with simulated learners in placement.test.ts, guessers included.
 */
const KNOWN_BELOW = 0.95;
const KNOWN_ABOVE = 0.05;
const SLOPE = 0.8;

function knownChance(k: number, c: number): number {
  return KNOWN_ABOVE + (KNOWN_BELOW - KNOWN_ABOVE) / (1 + Math.exp(-SLOPE * (c - 0.5 - k)));
}

function chapterIndexOfWords(chapters: readonly PlacementChapter[]): Map<string, number> {
  const index = new Map<string, number>();
  chapters.forEach((chapter, i) => {
    for (const wordId of chapter.wordIds) index.set(wordId, i);
  });
  return index;
}

/**
 * The probability of each `c` from 0 to the number of chapters, given the answers. Starts even (every level is as
 * likely) and is normalised after each answer. An answer to a word that is not in `chapters` is ignored.
 */
export function placementPosterior(
  chapters: readonly PlacementChapter[],
  answers: readonly PlacementProbe[],
): number[] {
  const chapterOf = chapterIndexOfWords(chapters);
  let posterior = Array.from({ length: chapters.length + 1 }, () => 1 / (chapters.length + 1));
  for (const answered of answers) {
    const k = chapterOf.get(answered.wordId);
    if (k === undefined) continue;
    const guess = 1 / Math.max(1, answered.optionCount);
    const likely = posterior.map((p, c) => {
      const right = guess + (1 - guess) * knownChance(k, c);
      return p * (answered.correct ? right : 1 - right);
    });
    const total = likely.reduce((sum, p) => sum + p, 0);
    posterior = likely.map((p) => p / total);
  }
  return posterior;
}

/** The smallest `c` whose cumulative probability reaches `q`. */
function quantile(posterior: readonly number[], q: number): number {
  let cumulative = 0;
  for (let c = 0; c < posterior.length; c += 1) {
    cumulative += posterior[c];
    if (cumulative >= q - 1e-12) return c;
  }
  return posterior.length - 1;
}

function confident(posterior: readonly number[]): boolean {
  for (let start = 0; start + PLACEMENT_WINDOW <= posterior.length; start += 1) {
    let mass = 0;
    for (let c = start; c < start + PLACEMENT_WINDOW; c += 1) mass += posterior[c];
    if (mass >= PLACEMENT_CONFIDENCE) return true;
  }
  return false;
}

/** The word of a chapter not asked yet nearest its middle (the earlier one on a tie), or null when all were asked. */
function middleUnasked(chapter: PlacementChapter, asked: ReadonlySet<string>): string | null {
  const middle = (chapter.wordIds.length - 1) / 2;
  const unasked = chapter.wordIds
    .map((wordId, i) => ({ wordId, distance: Math.abs(i - middle) }))
    .filter(({ wordId }) => !asked.has(wordId));
  // A stable sort keeps the earlier word first among equally near ones.
  return unasked.sort((a, b) => a.distance - b.distance)[0]?.wordId ?? null;
}

/**
 * The word to ask from the chapter at the posterior's median, or from the nearest chapter that still has a word not
 * asked. Null when every word was asked.
 */
function nextWord(
  chapters: readonly PlacementChapter[],
  posterior: readonly number[],
  asked: ReadonlySet<string>,
): string | null {
  const target = Math.min(quantile(posterior, 0.5), chapters.length - 1);
  for (let distance = 0; distance < chapters.length; distance += 1) {
    for (const i of [target - distance, target + distance]) {
      if (i < 0 || i >= chapters.length) continue;
      const wordId = middleUnasked(chapters[i], asked);
      if (wordId !== null) return wordId;
    }
  }
  return null;
}

/**
 * The next step of the test from the answers so far: the word to ask, or the chapter teaching starts at. The same
 * answers always give the same step, so a test can be replayed from its answers.
 */
export function placementStep(
  chapters: readonly PlacementChapter[],
  answers: readonly PlacementProbe[],
): PlacementStep {
  if (chapters.length === 0) throw new Error('A placement test needs a pack with at least one chapter.');
  const posterior = placementPosterior(chapters, answers);
  const finish = (): PlacementStep => ({
    done: true,
    startChapter: Math.min(quantile(posterior, PLACEMENT_QUANTILE), chapters.length - 1),
  });
  if (answers.length >= PLACEMENT_MAX_ITEMS) return finish();
  if (answers.length >= PLACEMENT_MIN_ITEMS && confident(posterior)) return finish();
  const nextWordId = nextWord(chapters, posterior, new Set(answers.map((answered) => answered.wordId)));
  return nextWordId === null ? finish() : { done: false, nextWordId };
}
