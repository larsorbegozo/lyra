import { buildPath } from '@/core/path';
import { BUNDLED_PACKS } from '@/data/bundled-packs';
import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';

// Where a new learner of the bundled pack is first taught: the words of the first step of the path. Only tests import this.
const [pack] = BUNDLED_PACKS;
const [firstStep] = buildPath(
  pack!.groups.map((group) => ({ id: group.id, suggested: pack!.starterGroupIds.includes(group.id), parts: group.parts })),
);
if (firstStep?.kind !== 'step') throw new Error('The bundled pack has no first step.');
const firstParts = new Set(firstStep.wordIds);

/** How many new words the first session teaches: the words of the first step. */
export const FIRST_LESSON_NEW_WORDS = firstStep.wordIds.length;

/** The place in the pack's chapters of the one holding the first word taught. */
export const FIRST_LESSON_INDEX = pack!.chapters.findIndex((chapter) => chapter.wordIds.some((id) => firstParts.has(id)));
export const FIRST_LESSON_CHAPTER = pack!.chapters[FIRST_LESSON_INDEX]!;

/** The part holding the first word taught, with its group's title and its number in the group. */
const firstId = FIRST_LESSON_CHAPTER.wordIds.find((wordId) => firstParts.has(wordId));
const firstGroup = pack!.groups.find((group) => group.parts.some((part) => part.wordIds.includes(firstId!)))!;
export const FIRST_LESSON_PART = {
  groupId: firstGroup.id,
  groupTitle: firstGroup.title,
  number: firstGroup.parts.findIndex((part) => part.wordIds.includes(firstId!)) + 1,
  wordIds: firstGroup.parts.find((part) => part.wordIds.includes(firstId!))!.wordIds,
};

/** The first word a new learner is taught, as the database stores it. */
export async function firstTaughtWord(db: SqlDatabase): Promise<StoredWord> {
  const id = FIRST_LESSON_CHAPTER.wordIds.find((wordId) => firstParts.has(wordId));
  const word = (await listAllWords(db)).find((candidate) => candidate.id === id);
  if (!word) throw new Error('The first word taught is not installed.');
  return word;
}
