import { BUNDLED_PACKS } from '@/data/bundled-packs';
import type { SqlDatabase } from '@/data/sql-database';
import { listWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';

// Where a new learner of the bundled pack is first taught: the first part, in teaching order, of the suggested groups.
// Only tests import this.
const [pack] = BUNDLED_PACKS;
const firstParts = new Set(
  pack!.groups.filter((group) => pack!.starterGroupIds.includes(group.id)).flatMap((group) => group.parts[0]!.wordIds),
);

/** The place in the pack's chapters of the one holding the first word taught. */
export const FIRST_LESSON_INDEX = pack!.chapters.findIndex((chapter) => chapter.wordIds.some((id) => firstParts.has(id)));
export const FIRST_LESSON_CHAPTER = pack!.chapters[FIRST_LESSON_INDEX]!;

/** The first word a new learner is taught, as the database stores it. */
export async function firstTaughtWord(db: SqlDatabase): Promise<StoredWord> {
  const id = FIRST_LESSON_CHAPTER.wordIds.find((wordId) => firstParts.has(wordId));
  const word = (await listWords(db, 1000)).find((candidate) => candidate.id === id);
  if (!word) throw new Error('The first word taught is not installed.');
  return word;
}
