// Turns a pack folder (pack.meta.json + glosses.txt + chapters.txt + its frequency word list) into the pack file.
// Shared by `npm run build:pack` and content/packs.test.ts, so the line format is parsed in exactly one place.
// A pack folder is `content/packs/<target>-<learner>/`; nothing here knows which languages a pack teaches.
const { existsSync, readdirSync, readFileSync } = require('node:fs');
const { basename, join, resolve } = require('node:path');

const { keyOf, readBlocks, readChapters, wordId } = require('./chapters-file.cjs');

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
 * Calls `read` for every line of a pack's text file that is neither blank nor a `#` comment, with where it is, for error
 * messages. A file that does not exist has no lines.
 */
function eachLine(path, read) {
  if (!existsSync(path)) return;
  readFileSync(path, 'utf8')
    .split(/\r?\n/)
    .forEach((line, index) => {
      if (line.trim() !== '' && !line.startsWith('#')) read(line, `${basename(path)} line ${index + 1}`);
    });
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
  eachLine(examplesPath, (line, where) => {
    const [id, sourceId, example, exampleTranslation, ...extra] = line.split(' | ').map((part) => part.trim());
    if (!id || !sourceId || !example || !exampleTranslation || extra.length > 0) {
      throw new Error(`${where}: expected "word id | source id | sentence | translation"`);
    }
    if (examples.has(id)) throw new Error(`${where}: "${id}" already has an example`);
    examples.set(id, { example, exampleTranslation });
  });
  return examples;
}

/**
 * One definition per line: `word id | definition`, in the learner's language. `#` at the start of a line is a comment.
 * The file is optional and need not cover every word.
 */
function readDefinitions(definitionsPath) {
  const definitions = new Map();
  eachLine(definitionsPath, (line, where) => {
    const [id, definition, ...extra] = line.split(' | ').map((part) => part.trim());
    if (!id || !definition || extra.length > 0) throw new Error(`${where}: expected "word id | definition"`);
    if (definitions.has(id)) throw new Error(`${where}: "${id}" already has a definition`);
    definitions.set(id, definition);
  });
  return definitions;
}

/**
 * One checked example per line: `word id | one` when its words go in only one right order, `word id | free` when they
 * also go in another (docs/ARCHITECTURE.md, Example word order). `#` at the start of a line is a comment. The file is
 * optional and need not cover every word: a word not listed has not been checked.
 */
function readWordOrders(wordOrdersPath) {
  const orders = new Map();
  eachLine(wordOrdersPath, (line, where) => {
    const [id, order, ...extra] = line.split(' | ').map((part) => part.trim());
    if (!id || !['one', 'free'].includes(order) || extra.length > 0) {
      throw new Error(`${where}: expected "word id | one" or "word id | free"`);
    }
    if (orders.has(id)) throw new Error(`${where}: "${id}" is already checked`);
    orders.set(id, order);
  });
  return orders;
}

/**
 * One group per line of terms that sound the same: `term | term`. `#` at the start of a line is a comment. The file is
 * optional. Returns term -> the other terms of its group.
 */
function readSoundalikes(soundalikesPath, terms) {
  const soundsLike = new Map();
  eachLine(soundalikesPath, (line, where) => {
    const group = line.split('|').map((term) => term.trim());
    if (group.length < 2 || new Set(group).size !== group.length) throw new Error(`${where}: expected "term | term"`);
    for (const term of group) {
      if (!terms.has(term)) throw new Error(`${where}: "${term}" is not a term of this pack`);
      if (soundsLike.has(term)) throw new Error(`${where}: "${term}" is already in a group`);
      soundsLike.set(term, group.filter((other) => other !== term));
    }
  });
  return soundsLike;
}

/**
 * "## kind | Title" blocks, one word per line written as in glosses.txt. The file is optional; when present it lists
 * every word of the pack once. Returns word key (`term[#sense]`) -> kind; the pack validator checks the kinds.
 */
function readPartsOfSpeech(path, keys) {
  const kinds = new Map();
  if (!existsSync(path)) return kinds;
  for (const { id: kind, lines } of readBlocks(path, 'kind | Title')) {
    for (const key of lines) {
      if (!keys.has(key)) throw new Error(`parts-of-speech.txt: "${key}" is not a word of this pack`);
      if (kinds.has(key)) throw new Error(`parts-of-speech.txt: "${key}" is listed twice`);
      kinds.set(key, kind);
    }
  }
  const missing = [...keys].filter((key) => !kinds.has(key));
  if (missing.length > 0) throw new Error(`parts-of-speech.txt: missing ${missing.slice(0, 5).join(', ')}`);
  return kinds;
}

/**
 * The file name part of a word's recordings: its id without the pack prefix, dots turned into underscores
 * (`en-es.fly.move` -> `fly_move`). Must match `slug` in generate-audio.py, which writes the files.
 */
function audioSlug(id, idPrefix) {
  return id.slice(idPrefix.length + 1).replaceAll('.', '_');
}

/** The recordings of a word that exist in the pack's audio folder, as paths relative to the pack folder. */
function recordingsOf(packDir, id, idPrefix, hasExample) {
  const name = audioSlug(id, idPrefix);
  const found = (kind) => (existsSync(join(packDir, 'audio', `${name}.${kind}.m4a`)) ? `audio/${name}.${kind}.m4a` : undefined);
  const audio = found('word');
  const exampleAudio = hasExample ? found('sentence') : undefined;
  const exampleSlowAudio = hasExample ? found('slow') : undefined;
  return {
    ...(audio ? { audio } : {}),
    ...(exampleAudio ? { exampleAudio } : {}),
    ...(exampleSlowAudio ? { exampleSlowAudio } : {}),
  };
}

/** Builds the pack for one folder. Deterministic: the same inputs always give the same pack. */
function buildPack(packDir) {
  const contentDir = resolve(packDir, '..', '..');
  const { wordList, citationForms = {}, pack: header } = JSON.parse(readFileSync(join(packDir, 'pack.meta.json'), 'utf8'));
  const ranks = readWordRanks(join(contentDir, wordList));
  const entries = readEntries(join(packDir, 'glosses.txt'));
  const examples = readExamples(join(packDir, 'examples.txt'));
  const definitions = readDefinitions(join(packDir, 'definitions.txt'));
  const wordOrders = readWordOrders(join(packDir, 'word-order.txt'));

  for (const { term } of entries) {
    if (!ranks.has(term)) throw new Error(`"${term}" is not in ${wordList}, so its license is unknown. Remove it.`);
  }

  const soundsLike = readSoundalikes(join(packDir, 'soundalikes.txt'), new Set(entries.map((entry) => entry.term)));
  const partsOfSpeech = readPartsOfSpeech(join(packDir, 'parts-of-speech.txt'), new Set(entries.map(keyOf)));
  const idPrefix = `${header.targetLanguage}-${header.learnerLanguage}`;
  const words = entries
    .map((entry, position) => ({ entry, position }))
    .sort((a, b) => ranks.get(a.entry.term) - ranks.get(b.entry.term) || a.position - b.position)
    .map(({ entry: { term, sense, translations, hint } }) => {
      const id = [idPrefix, term, sense].filter(Boolean).join('.');
      const example = examples.get(id);
      const partOfSpeech = partsOfSpeech.get(keyOf({ term, sense }));
      // How the word is named on its own, from a template per part of speech in pack.meta.json ("to {term}").
      const citationForm = citationForms[partOfSpeech]?.replace('{term}', term);
      const definition = definitions.get(id);
      const exampleOrder = wordOrders.get(id);
      return {
        id,
        term,
        translations,
        ...(hint ? { hint } : {}),
        ...(definition ? { definition } : {}),
        ...(partOfSpeech ? { partOfSpeech } : {}),
        ...(citationForm ? { citationForm } : {}),
        ...example,
        ...(exampleOrder ? { exampleOrder } : {}),
        ...recordingsOf(packDir, id, idPrefix, example !== undefined),
        ...(soundsLike.has(term) ? { soundsLike: soundsLike.get(term) } : {}),
      };
    });

  const wordIds = new Set(words.map((word) => word.id));
  for (const [file, byId] of [['examples.txt', examples], ['definitions.txt', definitions], ['word-order.txt', wordOrders]]) {
    for (const id of byId.keys()) {
      if (!wordIds.has(id)) throw new Error(`${file}: "${id}" is not a word of this pack`);
    }
  }

  const chaptersPath = join(packDir, 'chapters.txt');
  if (!existsSync(chaptersPath)) throw new Error(`${chaptersPath} is missing: write topics.txt, then run \`npm run build:chapters\``);
  const idsOf = (keys, file, unit) =>
    keys.map((key) => {
      const id = wordId(key, idPrefix);
      if (!wordIds.has(id)) throw new Error(`${file}: "${id}" in "${unit}" is not a word of this pack`);
      return id;
    });
  const chapters = readChapters(chaptersPath).map(({ id, title, words: keys }) => ({
    id,
    title,
    wordIds: idsOf(keys, 'chapters.txt', id),
  }));

  const partsPath = join(packDir, 'parts.txt');
  if (!existsSync(partsPath)) throw new Error(`${partsPath} is missing: write topics.txt, then run \`npm run build:parts\``);
  // parts.txt has the shape of chapters.txt, and lists a group's parts together.
  const subtitles = new Map(
    readBlocks(join(packDir, 'topics.txt'), 'topic id | Title | Subtitle').map(({ id, subtitle }) => [id, subtitle]),
  );
  // How each topic looks (its group's color and icon). A topic is the same in every language pair, so this is one file.
  const looks = JSON.parse(readFileSync(join(contentDir, 'topics.json'), 'utf8'));
  const groups = [];
  for (const { id, topicId, title, words: keys } of readChapters(partsPath)) {
    if (groups.at(-1)?.id !== topicId) {
      const subtitle = subtitles.get(topicId);
      if (!subtitle) throw new Error(`topics.txt: "${topicId}" needs a subtitle`);
      if (!looks[topicId]) throw new Error(`topics.json: "${topicId}" needs a color and an icon`);
      groups.push({ id: topicId, title, subtitle, ...looks[topicId], parts: [] });
    }
    groups.at(-1).parts.push({ id, wordIds: idsOf(keys, 'parts.txt', id) });
  }
  return { ...header, words, chapters, groups };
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

/**
 * The module that maps every recording of every pack to the file Metro bundles. Metro needs a static import for
 * each file, so this is generated: `<pack id>/<path in the pack>` -> asset. The pack id is `<target>:<learner>`, the
 * same id the database stores as `pack_id`, so a stored word's recording is found without knowing folder names.
 */
function bundledAudioModule(packsDir) {
  const imports = [];
  const entries = [];
  for (const folder of packFolders(packsDir)) {
    const { pack: header } = JSON.parse(readFileSync(join(packsDir, folder, 'pack.meta.json'), 'utf8'));
    const files = existsSync(join(packsDir, folder, 'audio')) ? readdirSync(join(packsDir, folder, 'audio')).sort() : [];
    for (const file of files.filter((name) => name.endsWith('.m4a'))) {
      const variable = `audio${imports.length}`;
      imports.push(`import ${variable} from '../../content/packs/${folder}/audio/${file}';`);
      entries.push(`  '${header.targetLanguage}:${header.learnerLanguage}/audio/${file}': ${variable},`);
    }
  }
  return [
    '// Generated by `npm run build:pack` from the recordings in content/packs. Do not edit.',
    ...imports,
    '',
    '/** Bundled recordings by `<pack id>/<path in the pack>`. Use `bundledAudioSource`, not this table. */',
    'export const BUNDLED_AUDIO: Readonly<Record<string, number>> = {',
    ...entries,
    '};',
    '',
  ].join('\n');
}

module.exports = { buildPack, bundledAudioModule, examplesTable, packFolders, readEntries, readWordOrders, readWordRanks };
