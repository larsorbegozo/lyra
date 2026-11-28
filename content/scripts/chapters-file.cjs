// How a pack's text files name words and chapters, shared by pack-source.cjs (which puts chapters in pack.json) and
// chapter-source.cjs (which builds chapters.txt from topics.txt), so each format is parsed in exactly one place.
const { readFileSync } = require('node:fs');

/** `term[#sense]` as written in glosses.txt, topics.txt and chapters.txt. */
const keyOf = ({ term, sense }) => (sense ? `${term}#${sense}` : term);
/** The word id the pack stores, for example `right#side` in en-es is `en-es.right.side`. */
const wordId = (key, idPrefix) => `${idPrefix}.${key.replaceAll('#', '.')}`;

/**
 * The blocks of a topics.txt, chapters.txt or parts.txt: a `## id | Title` line, with a `| Subtitle` in topics.txt, then
 * one word per line. `#` lines are comments. `describe` says what the file's headers look like, for the error message.
 */
function readBlocks(path, describe) {
  const blocks = [];
  readFileSync(path, 'utf8')
    .split(/\r?\n/)
    .forEach((line, index) => {
      const text = line.trim();
      const where = `${path} line ${index + 1}`;
      if (text.startsWith('##')) {
        const [id, title, subtitle, ...extra] = text.slice(2).split('|').map((part) => part.trim());
        if (!id || !title || extra.length > 0 || blocks.some((block) => block.id === id)) {
          throw new Error(`${where}: expected a new "## ${describe}"`);
        }
        blocks.push({ id, title, subtitle, lines: [] });
      } else if (text !== '' && !text.startsWith('#')) {
        if (blocks.length === 0) throw new Error(`${where}: a word before any "## ${describe}" line`);
        blocks.at(-1).lines.push(text);
      }
    });
  return blocks;
}

/** chapters.txt: `## topic id.level | Title`, then one word per line. Returns the chapters in teaching order. */
function readChapters(chaptersPath) {
  return readBlocks(chaptersPath, 'topic id.level | Title').map(({ id, title, lines }) => {
    const match = /^(.+)\.(\d+)$/.exec(id);
    if (!match) throw new Error(`${chaptersPath}: "${id}" is not "topic id.level"`);
    return { id, topicId: match[1], level: Number(match[2]), title, words: lines };
  });
}

module.exports = { keyOf, readBlocks, readChapters, wordId };
