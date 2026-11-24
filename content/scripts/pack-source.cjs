// Turns a pack folder (pack.meta.json + glosses.txt + its frequency word list) into the pack file.
// Shared by `npm run build:pack` and content/packs.test.ts, so the line format is parsed in exactly one place.
// A pack folder is `content/packs/<target>-<learner>/`; nothing here knows which languages a pack teaches.
const { existsSync, readdirSync, readFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

/** Word -> frequency rank (1 = most frequent), from a CSV whose first column is the word. */
function readWordRanks(csvPath) {
  const [, ...rows] = readFileSync(csvPath, 'utf8').trim().split(/\r?\n/);
  const ranks = new Map();
  for (const row of rows) {
    const lemma = row.split(',')[0].trim();
    if (!ranks.has(lemma)) ranks.set(lemma, ranks.size + 1);
  }
  return ranks;
}

/**
 * One word per line: `term[#sense] | meaning ; variant | hint`. `#` at the start of a line is a comment.
 * The sense name is part of the word's permanent id, and is required when a term has more than one line.
 */
function readEntries(glossesPath) {
  const entries = [];
  const lines = readFileSync(glossesPath, 'utf8').split(/\r?\n/);
  lines.forEach((line, index) => {
    if (line.trim() === '' || line.startsWith('#')) return;
    const where = `glosses.txt line ${index + 1}`;
    const [head, meanings, hint, ...extra] = line.split(' | ').map((part) => part.trim());
    const [term, sense, ...moreSenses] = (head ?? '').split('#');
    const translations = (meanings ?? '').split(' ; ').map((m) => m.trim()).filter(Boolean);
    if (!term || moreSenses.length > 0 || sense === '' || translations.length === 0 || extra.length > 0 || hint === '') {
      throw new Error(`${where}: expected "term[#sense] | meaning ; variant | hint"`);
    }
    entries.push({ term, sense, translations, hint });
  });

  const uses = new Map();
  for (const { term, sense } of entries) uses.set(term, [...(uses.get(term) ?? []), sense]);
  for (const [term, senses] of uses) {
    if (senses.length > 1 && senses.some((s) => s === undefined)) {
      throw new Error(`"${term}" has several lines, so each needs a "#sense" name`);
    }
    if (new Set(senses).size !== senses.length) throw new Error(`"${term}" repeats a "#sense" name`);
  }
  return entries;
}

/**
 * One example per line: `word id | source sentence id | sentence | translation`. The source sentence id is kept in the
 * file for provenance (it is not stored in the pack). `#` at the start of a line is a comment. The file is optional.
 */
function readExamples(examplesPath) {
  const examples = new Map();
  if (!existsSync(examplesPath)) return examples;
  readFileSync(examplesPath, 'utf8')
    .split(/\r?\n/)
    .forEach((line, index) => {
      if (line.trim() === '' || line.startsWith('#')) return;
      const where = `examples.txt line ${index + 1}`;
      const [id, sourceId, example, exampleTranslation, ...extra] = line.split(' | ').map((part) => part.trim());
      if (!id || !sourceId || !example || !exampleTranslation || extra.length > 0) {
        throw new Error(`${where}: expected "word id | source id | sentence | translation"`);
      }
      if (examples.has(id)) throw new Error(`${where}: "${id}" already has an example`);
      examples.set(id, { example, exampleTranslation });
    });
  return examples;
}

/** Builds the pack for one folder. Deterministic: the same inputs always give the same pack. */
function buildPack(packDir) {
  const contentDir = resolve(packDir, '..', '..');
  const { wordList, pack: header } = JSON.parse(readFileSync(join(packDir, 'pack.meta.json'), 'utf8'));
  const ranks = readWordRanks(join(contentDir, wordList));
  const entries = readEntries(join(packDir, 'glosses.txt'));
  const examples = readExamples(join(packDir, 'examples.txt'));

  for (const { term } of entries) {
    if (!ranks.has(term)) throw new Error(`"${term}" is not in ${wordList}, so its license is unknown. Remove it.`);
  }

  const idPrefix = `${header.targetLanguage}-${header.learnerLanguage}`;
  const words = entries
    .map((entry, position) => ({ entry, position }))
    .sort((a, b) => ranks.get(a.entry.term) - ranks.get(b.entry.term) || a.position - b.position)
    .map(({ entry: { term, sense, translations, hint } }) => {
      const id = [idPrefix, term, sense].filter(Boolean).join('.');
      return { id, term, translations, ...(hint ? { hint } : {}), ...examples.get(id) };
    });

  const wordIds = new Set(words.map((word) => word.id));
  for (const id of examples.keys()) {
    if (!wordIds.has(id)) throw new Error(`examples.txt: "${id}" is not a word of this pack`);
  }
  return { ...header, words };
}

/** A markdown table of every word, its accepted answers and its example, for reading the whole pack at a glance. */
function examplesTable(pack) {
  const prefix = `${pack.targetLanguage}-${pack.learnerLanguage}.`;
  const rows = pack.words.map(
    (w, i) => `| ${i + 1} | \`${w.id.slice(prefix.length)}\` (${w.translations.join(' / ')}) | ${w.example ?? ''} | ${w.exampleTranslation ?? ''} |`,
  );
  const header = [
    '# Examples',
    '',
    'Generated by `npm run build:pack` from `pack.json`. Edit `examples.txt`, not this file.',
    '',
    '| # | Word (answers) | English | Spanish |',
    '|---|---|---|---|',
  ];
  return `${[...header, ...rows].join('\n')}\n`;
}

/** The pack folders under `packsDir`: the ones that have a pack.meta.json. */
function packFolders(packsDir) {
  return readdirSync(packsDir).filter((name) => existsSync(join(packsDir, name, 'pack.meta.json')));
}

module.exports = { buildPack, examplesTable, packFolders };
