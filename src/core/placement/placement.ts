// The placement test (design/DESIGN.md §14, "Prueba de nivel"; docs/ARCHITECTURE.md, "Placement test"): which word to
// ask next, when to stop, and which part teaching starts at. Pure data in, data out. It only reads the pack's teaching
// order, so it works offline and for any language pair; it never rates or schedules a word.
//
// The unknown is `c`, the first part (in teaching order) the learner does not know: 0 knows none, the number of
// parts knows them all. Every answer updates a probability for each `c` (Bayes). The next word comes from where the
// learner is most uncertain, and the start part is a cautious reading of the result: when unsure, place lower.

/** A part in the pack's teaching order, with its words in their teaching order. */
export interface PlacementPart {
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
      /** Index in the teaching order of the part teaching starts at; the parts before it are checked. */
      startPart: number;
    };

/** The test asks at least this many words before it may stop… */
export const PLACEMENT_MIN_ITEMS = 12;
/** …and never more than this many. */
export const PLACEMENT_MAX_ITEMS = 24;
/** It stops early once this share of the probability lies within PLACEMENT_WINDOW neighbouring parts. */
export const PLACEMENT_CONFIDENCE = 0.8;
export const PLACEMENT_WINDOW = 3;
/** The start part is this quantile of the result: below the middle, so a doubtful learner is placed lower. */
export const PLACEMENT_QUANTILE = 0.25;

/**
 * The chance that a learner whose level is `c` knows a word of part `k`: about KNOWN_BELOW well before `c`, about
 * KNOWN_ABOVE well after it, and a soft slope in between (SLOPE per part), because nobody knows every word up to a
 * line and none after it. Tuned with simulated learners in placement.test.ts, guessers included.
 */
const KNOWN_BELOW = 0.95;
const KNOWN_ABOVE = 0.05;
const SLOPE = 0.8;

function knownChance(k: number, c: number): number {
  return KNOWN_ABOVE + (KNOWN_BELOW - KNOWN_ABOVE) / (1 + Math.exp(-SLOPE * (c - 0.5 - k)));
}

function partIndexOfWords(parts: readonly PlacementPart[]): Map<string, number> {
  const index = new Map<string, number>();
  parts.forEach((part, i) => {
    for (const wordId of part.wordIds) index.set(wordId, i);
  });
  return index;
}

/**
 * The probability of each `c` from 0 to the number of parts, given the answers. Starts even (every level is as
 * likely) and is normalised after each answer. An answer to a word that is not in `parts` is ignored.
 */
export function placementPosterior(
  parts: readonly PlacementPart[],
  answers: readonly PlacementProbe[],
): number[] {
  const partOf = partIndexOfWords(parts);
  let posterior = Array.from({ length: parts.length + 1 }, () => 1 / (parts.length + 1));
  for (const answered of answers) {
    const k = partOf.get(answered.wordId);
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

/** The word of a part not asked yet nearest its middle (the earlier one on a tie), or null when all were asked. */
function middleUnasked(part: PlacementPart, asked: ReadonlySet<string>): string | null {
  const middle = (part.wordIds.length - 1) / 2;
  const unasked = part.wordIds
    .map((wordId, i) => ({ wordId, distance: Math.abs(i - middle) }))
    .filter(({ wordId }) => !asked.has(wordId));
  // A stable sort keeps the earlier word first among equally near ones.
  return unasked.sort((a, b) => a.distance - b.distance)[0]?.wordId ?? null;
}

/**
 * The word to ask from the part at the posterior's median, or from the nearest part that still has a word not
 * asked. Null when every word was asked.
 */
function nextWord(
  parts: readonly PlacementPart[],
  posterior: readonly number[],
  asked: ReadonlySet<string>,
): string | null {
  const target = Math.min(quantile(posterior, 0.5), parts.length - 1);
  for (let distance = 0; distance < parts.length; distance += 1) {
    for (const i of [target - distance, target + distance]) {
      if (i < 0 || i >= parts.length) continue;
      const wordId = middleUnasked(parts[i], asked);
      if (wordId !== null) return wordId;
    }
  }
  return null;
}

/**
 * The next step of the test from the answers so far: the word to ask, or the part teaching starts at. The same
 * answers always give the same step, so a test can be replayed from its answers.
 */
export function placementStep(
  parts: readonly PlacementPart[],
  answers: readonly PlacementProbe[],
): PlacementStep {
  if (parts.length === 0) throw new Error('A placement test needs a pack with at least one part.');
  const posterior = placementPosterior(parts, answers);
  const finish = (): PlacementStep => ({
    done: true,
    startPart: Math.min(quantile(posterior, PLACEMENT_QUANTILE), parts.length - 1),
  });
  if (answers.length >= PLACEMENT_MAX_ITEMS) return finish();
  if (answers.length >= PLACEMENT_MIN_ITEMS && confident(posterior)) return finish();
  const nextWordId = nextWord(parts, posterior, new Set(answers.map((answered) => answered.wordId)));
  return nextWordId === null ? finish() : { done: false, nextWordId };
}

/** The exercise type stored on every placement answer, which is history and never study. Never renamed once shipped. */
export const PLACEMENT_EXERCISE = 'placement-test';
