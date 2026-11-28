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

/** `term[#sense]` as written in glosses.txt, topics.txt and chapters.txt. */
export function keyOf(entry: { term: string; sense?: string | undefined }): string;
/** The word id a pack stores for a key: `right#side` in en-es is `en-es.right.side`. */
export function wordId(key: string, idPrefix: string): string;
export function readBlocks(
  path: string,
  describe: string,
): { id: string; title: string; subtitle: string | undefined; lines: string[] }[];
/** The chapters of a pack's chapters.txt, in teaching order. */
export function readChapters(chaptersPath: string): Chapter[];
