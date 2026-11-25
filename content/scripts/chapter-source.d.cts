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
export interface Chapter {
  /** `<topic id>.<level>`. */
  id: string;
  topicId: string;
  level: number;
  /** The topic's title and the level, for example "Casa y comida 1". */
  title: string;
  /** Word keys (`term[#sense]`), easiest first. */
  words: string[];
}

export function readTopics(topicsPath: string): Topic[];
export function readChapters(chaptersPath: string): Chapter[];
/** The chapters of a pack folder, from its topics.txt, in teaching order. */
export function buildChapters(packDir: string): Chapter[];
export function chaptersFile(chapters: readonly Chapter[]): string;
/** Cuts an already sorted list into levels of `LEVEL_SIZE`, a short remainder joining the level before it. */
export function sliceLevels<T>(sorted: readonly T[]): T[][];
export function teachingOrder<T extends { level: number; meanRank: number }>(chapters: readonly T[]): T[];
/** `term[#sense]` as written in glosses.txt and topics.txt. */
export function keyOf(entry: { term: string; sense?: string | undefined }): string;
/** The word id a pack stores for a key: `right#side` in en-es is `en-es.right.side`. */
export function wordId(key: string, idPrefix: string): string;
