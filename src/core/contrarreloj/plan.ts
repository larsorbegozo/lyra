import { hash, seeded, shuffle } from '../random';

// What a timed run asks, from its seed alone, so the same seed over the same words gives the same run on any device
// (docs/ARCHITECTURE.md, Contrarreloj).

/**
 * The generator for one choice of a run. `choice` names it ("options", 12), so each choice is independent of how many
 * numbers the others drew.
 */
export const runRandom = (seed: string, ...choice: readonly (string | number)[]): (() => number) =>
  seeded(hash([seed, ...choice].join(':')));

/**
 * The order of one pass over the run's words: pass 0 first, and a new pass only once every word has been asked. The
 * order `wordIds` arrive in does not matter.
 */
export const planPass = (seed: string, wordIds: readonly string[], pass: number): string[] =>
  shuffle([...wordIds].sort(), runRandom(seed, 'pass', pass));

/** Whether the Sí o no card of a question shows a right translation: half of them, by the seed. */
export const showsRightTranslation = (seed: string, question: number): boolean =>
  runRandom(seed, 'side', question)() < 0.5;
