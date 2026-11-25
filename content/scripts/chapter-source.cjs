// Turns a pack's topics (topics.txt) into chapters: each topic sorted from easiest to hardest and cut into levels of 20
// words, the levels of every topic then put in teaching order. Shared by `npm run build:chapters` and
// content/chapters.test.ts, so the file formats are parsed in exactly one place. Nothing here knows which languages a
// pack teaches: cognates are marked in the pack's own topics.txt, for its learner's language.
const { existsSync, readFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

const { readEntries, readWordRanks } = require('./pack-source.cjs');

/** Words per level. A topic's last level takes the remainder, unless that would leave it under MIN_LEVEL words. */
const LEVEL_SIZE = 20;
const MIN_LEVEL = 10;

// Difficulty = frequency rank (the main signal: up to a few hundred) + word length + whether it is a cognate (easier).
const LENGTH_WEIGHT = 10;
const COGNATE_BONUS = 150;

/** `term[#sense]` as written in glosses.txt and topics.txt. */
const keyOf = ({ term, sense }) => (sense ? `${term}#${sense}` : term);
const termOf = (key) => key.split('#')[0];
/** The word id the pack stores, for example `right#side` in en-es is `en-es.right.side`. */
const wordId = (key, idPrefix) => `${idPrefix}.${key.replaceAll('#', '.')}`;

/**
 * The blocks of a topics.txt or chapters.txt: a `## id | Title` line, then one word per line. `#` lines are comments.
 * `describe` says what the file's headers look like, for the error message.
 */
function readBlocks(path, describe) {
  const blocks = [];
  readFileSync(path, 'utf8')
    .split(/\r?\n/)
    .forEach((line, index) => {
      const text = line.trim();
      const where = `${path} line ${index + 1}`;
      if (text.startsWith('##')) {
        const [id, title, ...extra] = text.slice(2).split('|').map((part) => part.trim());
        if (!id || !title || extra.length > 0 || blocks.some((block) => block.id === id)) {
          throw new Error(`${where}: expected a new "## ${describe}"`);
        }
        blocks.push({ id, title, lines: [] });
      } else if (text !== '' && !text.startsWith('#')) {
        if (blocks.length === 0) throw new Error(`${where}: a word before any "## ${describe}" line`);
        blocks.at(-1).lines.push(text);
      }
    });
  return blocks;
}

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

/** chapters.txt: `## topic id.level | Title`, then one word per line. Returns the chapters in teaching order. */
function readChapters(chaptersPath) {
  return readBlocks(chaptersPath, 'topic id.level | Title').map(({ id, title, lines }) => {
    const match = /^(.+)\.(\d+)$/.exec(id);
    if (!match) throw new Error(`${chaptersPath}: "${id}" is not "topic id.level"`);
    return { id, topicId: match[1], level: Number(match[2]), title, words: lines };
  });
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

/** Builds the chapters of one pack folder from its topics.txt, glosses.txt and frequency list. Deterministic. */
function buildChapters(packDir) {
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

  const chapters = topics.flatMap((topic) => {
    const sorted = topic.words
      .map(({ key, cognate }) => {
        const rank = ranks.get(termOf(key));
        return { key, rank, score: difficulty({ rank, key, cognate }) };
      })
      .sort((a, b) => a.score - b.score || a.rank - b.rank || a.key.localeCompare(b.key));
    return sliceLevels(sorted).map((level, index) => ({
      level: index + 1,
      meanRank: level.reduce((sum, { rank }) => sum + rank, 0) / level.length,
      chapter: {
        id: `${topic.id}.${index + 1}`,
        topicId: topic.id,
        level: index + 1,
        title: `${topic.title} ${index + 1}`,
        words: level.map(({ key }) => key),
      },
    }));
  });
  return teachingOrder(chapters).map(({ chapter }) => chapter);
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
  MIN_LEVEL,
  buildChapters,
  chaptersFile,
  keyOf,
  readChapters,
  readTopics,
  sliceLevels,
  teachingOrder,
  wordId,
};
