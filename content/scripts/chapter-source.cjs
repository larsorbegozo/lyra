// Turns a pack's topics (topics.txt) into chapters: each topic sorted from easiest to hardest and cut into levels of 20
// words, the levels of every topic then put in teaching order. Shared by `npm run build:chapters` and
// content/chapters.test.ts, so the file formats are parsed in exactly one place. Nothing here knows which languages a
// pack teaches: cognates are marked in the pack's own topics.txt, for its learner's language.
const { readFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

const { keyOf, readBlocks, readChapters, wordId } = require('./chapters-file.cjs');
const { readEntries, readWordRanks } = require('./pack-source.cjs');

/** Words per level. A topic's last level takes the remainder, unless that would leave it under MIN_LEVEL words. */
const LEVEL_SIZE = 20;
const MIN_LEVEL = 10;

// Difficulty = frequency rank (the main signal: up to a few hundred) + word length + whether it is a cognate (easier).
const LENGTH_WEIGHT = 10;
const COGNATE_BONUS = 150;

const termOf = (key) => key.split('#')[0];

/**
 * topics.txt: `## topic id | Title`, then one word per line as `term[#sense]`, with a trailing `*` for a cognate.
 * Returns the topics in file order.
 */
function readTopics(topicsPath) {
  return readBlocks(topicsPath, 'topic id | Title').map(({ id, title, lines }) => ({
    id,
    title,
    words: lines.map((line) => {
      const cognate = line.endsWith('*');
      return { key: cognate ? line.slice(0, -1).trim() : line, cognate };
    }),
  }));
}

const difficulty = ({ rank, key, cognate }) => rank + LENGTH_WEIGHT * termOf(key).length - (cognate ? COGNATE_BONUS : 0);

/** Cuts a sorted list into levels of LEVEL_SIZE; a remainder under MIN_LEVEL joins the level before it. */
function sliceLevels(sorted) {
  const levels = [];
  for (let start = 0; start < sorted.length; start += LEVEL_SIZE) levels.push(sorted.slice(start, start + LEVEL_SIZE));
  const last = levels.at(-1);
  if (levels.length > 1 && last.length < MIN_LEVEL) {
    levels.pop();
    levels.at(-1).push(...last);
  }
  return levels;
}

/**
 * Teaching order: every topic's level 1 first, then the level 2s, and so on, so easy words from every topic come
 * first. Inside a level, the topic whose words are most frequent (lowest mean rank) comes first.
 */
function teachingOrder(items) {
  return items
    .map((item, position) => ({ item, position }))
    .sort((a, b) => a.item.level - b.item.level || a.item.meanRank - b.item.meanRank || a.position - b.position)
    .map(({ item }) => item);
}

/** Most parts a group opens in, and the fewest words a part has (docs/ARCHITECTURE.md, Word groups and keys). */
const MAX_PARTS = 4;
const MIN_PART = 10;

/** Cuts a group's sorted words into its parts, as even as possible, the earlier ones taking the remainder. */
function sliceParts(sorted) {
  const count = Math.max(1, Math.min(MAX_PARTS, Math.floor(sorted.length / MIN_PART)));
  const size = Math.floor(sorted.length / count);
  const longer = sorted.length % count;
  let start = 0;
  return Array.from({ length: count }, (_, index) => sorted.slice(start, (start += size + (index < longer ? 1 : 0))));
}

/**
 * The topics of one pack folder, each word with its frequency rank, easiest first. Checks that topics.txt gives every
 * word of glosses.txt exactly one topic. Deterministic.
 */
function sortedTopics(packDir) {
  const contentDir = resolve(packDir, '..', '..');
  const { wordList } = JSON.parse(readFileSync(join(packDir, 'pack.meta.json'), 'utf8'));
  const ranks = readWordRanks(join(contentDir, wordList));
  const known = new Set(readEntries(join(packDir, 'glosses.txt')).map(keyOf));
  const topics = readTopics(join(packDir, 'topics.txt'));

  const seen = new Set();
  for (const { key } of topics.flatMap((topic) => topic.words)) {
    if (!known.has(key)) throw new Error(`topics.txt: "${key}" is not a word of this pack`);
    if (seen.has(key)) throw new Error(`topics.txt: "${key}" is in more than one topic`);
    seen.add(key);
  }
  const missing = [...known].filter((key) => !seen.has(key));
  if (missing.length > 0) throw new Error(`topics.txt: no topic for ${missing.join(', ')}`);

  return topics.map((topic) => ({
    ...topic,
    words: topic.words
      .map(({ key, cognate }) => {
        const rank = ranks.get(termOf(key));
        return { key, rank, score: difficulty({ rank, key, cognate }) };
      })
      .sort((a, b) => a.score - b.score || a.rank - b.rank || a.key.localeCompare(b.key)),
  }));
}

const meanRank = (words) => words.reduce((sum, { rank }) => sum + rank, 0) / words.length;

/** Builds the chapters of one pack folder. Deterministic. */
function buildChapters(packDir) {
  const chapters = sortedTopics(packDir).flatMap((topic) =>
    sliceLevels(topic.words).map((level, index) => ({
      level: index + 1,
      meanRank: meanRank(level),
      chapter: {
        id: `${topic.id}.${index + 1}`,
        topicId: topic.id,
        level: index + 1,
        title: `${topic.title} ${index + 1}`,
        words: level.map(({ key }) => key),
      },
    })),
  );
  return teachingOrder(chapters).map(({ chapter }) => chapter);
}

/**
 * The parts of every group of one pack folder: a group is a whole topic, listed with the one whose first part is most
 * frequent first, each followed by its own parts in the order they open. Deterministic.
 */
function buildParts(packDir) {
  return sortedTopics(packDir)
    .map((topic) => ({ topic, parts: sliceParts(topic.words) }))
    .sort((a, b) => meanRank(a.parts[0]) - meanRank(b.parts[0]))
    .flatMap(({ topic, parts }) =>
      parts.map((words, index) => ({
        id: `${topic.id}.${index + 1}`,
        title: topic.title,
        words: words.map(({ key }) => key),
      })),
    );
}

/** The text of parts.txt: one block per part, a group's parts together and in order. */
function partsFile(parts) {
  const header = [
    '# Word groups of this pack and the parts they open in: one group per topic, its parts in order, easiest words first.',
    '# Generated once by `npm run build:parts` from topics.txt (content/scripts/chapter-source.cjs), then reviewed by',
    '# hand. A published part is never re-cut: a word added later joins a new part at the end of its group.',
    "# Format: `## topic id.part | Group title`, then the part's words, easiest first.",
    '',
  ];
  return [...header, ...parts.map((part) => [`## ${part.id} | ${part.title}`, ...part.words, ''].join('\n'))].join('\n');
}

/** The text of chapters.txt: one block per chapter, in teaching order. */
function chaptersFile(chapters) {
  const header = [
    "# Chapters of the first Lyra pack (en-es), in the order they are taught: every topic's level 1, then the level 2s, ...",
    '# Generated once by `npm run build:chapters` from topics.txt (difficulty: content/scripts/chapter-source.cjs), then',
    '# reviewed by hand. A published level is never re-cut: a word added later joins a new level at the end of its topic.',
    '# Format: `## topic id.level | Title`, then the chapter\'s words, easiest first.',
    '',
  ];
  const blocks = chapters.map((chapter) => [`## ${chapter.id} | ${chapter.title}`, ...chapter.words, ''].join('\n'));
  return [...header, ...blocks].join('\n');
}

module.exports = {
  LEVEL_SIZE,
  MAX_PARTS,
  MIN_LEVEL,
  MIN_PART,
  buildChapters,
  buildParts,
  chaptersFile,
  partsFile,
  keyOf,
  readChapters,
  readTopics,
  sliceLevels,
  sliceParts,
  teachingOrder,
  wordId,
};
