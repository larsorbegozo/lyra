import { readFileSync } from 'node:fs';

import {
  LEVEL_SIZE,
  MAX_PARTS,
  MIN_LEVEL,
  MIN_PART,
  buildChapters,
  buildParts,
  keyOf,
  readChapters,
  readTopics,
  sliceLevels,
  sliceParts,
  teachingOrder,
  wordId,
} from './scripts/chapter-source.cjs';
import { packFolders, readEntries } from './scripts/pack-source.cjs';

// Runs from the repository root (npm test). chapters.txt is the reviewed, frozen result: a published level is never
// re-cut, so these tests check that it is consistent with the pack and its topics, not that it equals a fresh build.
const PACKS_DIR = 'content/packs';
const FIRST_PACK = 'en-es';

describe('sliceLevels', () => {
  const numbers = (count: number) => Array.from({ length: count }, (_, index) => index);

  it('joins a remainder under MIN_LEVEL to the level before it', () => {
    expect(sliceLevels(numbers(2 * LEVEL_SIZE + 5)).map((level) => level.length)).toEqual([LEVEL_SIZE, LEVEL_SIZE + 5]);
  });

  it('keeps one short level for a small topic', () => {
    expect(sliceLevels(numbers(12)).map((level) => level.length)).toEqual([12]);
  });

  it('keeps a last level of at least MIN_LEVEL words as its own level', () => {
    expect(sliceLevels(numbers(LEVEL_SIZE + MIN_LEVEL)).map((level) => level.length)).toEqual([LEVEL_SIZE, MIN_LEVEL]);
  });

  it('never loses or reorders a word', () => {
    expect(sliceLevels(numbers(53)).flat()).toEqual(numbers(53));
  });
});

describe('sliceParts', () => {
  const sizes = (count: number) => sliceParts(Array.from({ length: count }, (_, index) => index)).map((part) => part.length);

  it.each([
    [4, [4]],
    [11, [11]],
    [19, [19]],
    [20, [10, 10]],
    [34, [12, 11, 11]],
    [80, [20, 20, 20, 20]],
    [90, [23, 23, 22, 22]],
  ])('cuts %i words into parts of %j', (count, expected) => {
    expect(sizes(count)).toEqual(expected);
  });

  it('never loses or reorders a word', () => {
    const words = Array.from({ length: 53 }, (_, index) => index);
    expect(sliceParts(words).flat()).toEqual(words);
  });
});

describe('teachingOrder', () => {
  it('puts every topic\'s level 1 before any level 2, and the more frequent topic first within a level', () => {
    const chapters = [
      { id: 'a.2', level: 2, meanRank: 10 },
      { id: 'b.1', level: 1, meanRank: 300 },
      { id: 'a.1', level: 1, meanRank: 20 },
    ];
    expect(teachingOrder(chapters).map((chapter) => chapter.id)).toEqual(['a.1', 'b.1', 'a.2']);
  });
});

describe.each(packFolders(PACKS_DIR).filter((folder) => folder === FIRST_PACK))('%s word groups', (folder) => {
  const packDir = `${PACKS_DIR}/${folder}`;
  const parts = readChapters(`${packDir}/parts.txt`);
  const topics = readTopics(`${packDir}/topics.txt`);
  const keys = readEntries(`${packDir}/glosses.txt`).map(keyOf);

  it('puts every word of the pack in exactly one part, in the group of its topic', () => {
    expect(parts.flatMap((part) => part.words).sort()).toEqual([...keys].sort());
    const topicOf = new Map(topics.flatMap((topic) => topic.words.map(({ key }) => [key, topic.id] as const)));
    for (const part of parts) for (const key of part.words) expect(topicOf.get(key)).toBe(part.topicId);
  });

  it('opens each group in at most MAX_PARTS parts of at least MIN_PART words, listed together and in order', () => {
    const groups = [...new Set(parts.map((part) => part.topicId))];
    expect(parts.map((part) => part.topicId)).toEqual(groups.flatMap((id) => parts.filter((part) => part.topicId === id).map(() => id)));
    for (const id of groups) {
      const levels = parts.filter((part) => part.topicId === id).map((part) => part.level);
      expect(levels).toEqual(levels.map((_, index) => index + 1));
      expect(levels.length).toBeLessThanOrEqual(MAX_PARTS);
    }
    for (const part of parts) expect(part.words.length).toBeGreaterThanOrEqual(MIN_PART);
  });

  // Holds until the pack ships; after that a part is frozen and words added later get parts of their own.
  it('is what build:parts makes from topics.txt', () => {
    expect(parts.map(({ id, title, words }) => ({ id, title, words }))).toEqual(buildParts(packDir));
  });

  it('suggests three starter groups', () => {
    const { pack } = JSON.parse(readFileSync(`${packDir}/pack.meta.json`, 'utf8')) as { pack: { starterGroupIds: string[] } };
    expect(pack.starterGroupIds).toHaveLength(3);
  });
});

describe.each(packFolders(PACKS_DIR).filter((folder) => folder === FIRST_PACK))('%s chapters', (folder) => {
  const packDir = `${PACKS_DIR}/${folder}`;
  const chapters = readChapters(`${packDir}/chapters.txt`);
  const topics = readTopics(`${packDir}/topics.txt`);
  const pack = JSON.parse(readFileSync(`${packDir}/pack.json`, 'utf8')) as { words: { id: string }[] };
  const keys = readEntries(`${packDir}/glosses.txt`).map(keyOf);

  it('puts every word of the pack in exactly one chapter', () => {
    const inChapters = chapters.flatMap((chapter) => chapter.words);
    expect([...inChapters].sort()).toEqual([...keys].sort());
  });

  it('names words the pack really has, by the ids it stores', () => {
    const ids = new Set(pack.words.map((word) => word.id));
    for (const chapter of chapters) for (const key of chapter.words) expect(ids.has(wordId(key, folder))).toBe(true);
  });

  it('gives every chapter between MIN_LEVEL and 30 words', () => {
    for (const chapter of chapters) {
      expect(chapter.words.length).toBeGreaterThanOrEqual(MIN_LEVEL);
      expect(chapter.words.length).toBeLessThanOrEqual(LEVEL_SIZE + MIN_LEVEL - 1);
    }
  });

  it('keeps chapter ids unique and the levels of each topic numbered 1, 2, 3... in order', () => {
    expect(new Set(chapters.map((chapter) => chapter.id)).size).toBe(chapters.length);
    for (const topic of topics) {
      const levels = chapters.filter((chapter) => chapter.topicId === topic.id).map((chapter) => chapter.level);
      expect(levels.length).toBeGreaterThan(0);
      expect(levels).toEqual(levels.map((_, index) => index + 1));
    }
  });

  it('keeps each word in the topic topics.txt gives it', () => {
    const topicOf = new Map(topics.flatMap((topic) => topic.words.map(({ key }) => [key, topic.id] as const)));
    for (const chapter of chapters) for (const key of chapter.words) expect(topicOf.get(key)).toBe(chapter.topicId);
  });

  it('teaches every topic\'s level 1 before any level 2', () => {
    const levels = chapters.map((chapter) => chapter.level);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
  });

  it('builds from topics.txt without error (every word has a topic, none twice)', () => {
    expect(() => buildChapters(packDir)).not.toThrow();
  });
});
