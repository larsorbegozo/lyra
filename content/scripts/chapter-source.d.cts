export const LEVEL_SIZE: number;
export const MIN_LEVEL: number;

export interface TopicWord {
  /** `term[#sense]`, as in glosses.txt. */
  key: string;
  /** Looks and means about the same in the learner's language, so it is easier. */
  cognate: boolean;
}
export interface Topic {
  id: string;
  /** In the learner's language. */
  title: string;
  words: TopicWord[];
}
import type { Chapter } from './chapters-file.cjs';

export type { Chapter };
export { keyOf, readChapters, wordId } from './chapters-file.cjs';

export function readTopics(topicsPath: string): Topic[];
/** The chapters of a pack folder, from its topics.txt, in teaching order. */
export function buildChapters(packDir: string): Chapter[];
export function chaptersFile(chapters: readonly Chapter[]): string;
/** Cuts an already sorted list into levels of `LEVEL_SIZE`, a short remainder joining the level before it. */
export function sliceLevels<T>(sorted: readonly T[]): T[][];
export function teachingOrder<T extends { level: number; meanRank: number }>(chapters: readonly T[]): T[];
