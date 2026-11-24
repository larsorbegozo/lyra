// Builds content/packs/en-es/pack.json from the NGSL frequency list and our glosses file.
// Run with `npm run build:pack`. Deterministic: the same inputs always give the same file.
// The result is checked by content/packs.test.ts through the app's own pack validator (parsePack).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const contentDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const packDir = join(contentDir, 'packs', 'en-es');

const TARGET_LANGUAGE = 'en';
const LEARNER_LANGUAGE = 'es';
const PACK_VERSION = 1;

/** NGSL lemma -> frequency rank order (1 = most frequent), from the official stats file. */
function readNgslRanks() {
  const [, ...rows] = readFileSync(join(contentDir, 'ngsl', 'NGSL_12_stats.csv'), 'utf8').trim().split(/\r?\n/);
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
function readEntries() {
  const entries = [];
  const lines = readFileSync(join(packDir, 'glosses.txt'), 'utf8').split(/\r?\n/);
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

const ranks = readNgslRanks();
const entries = readEntries();

for (const { term } of entries) {
  if (!ranks.has(term)) throw new Error(`"${term}" is not in the NGSL list, so its license is unknown. Remove it.`);
}

const words = entries
  .map((entry, position) => ({ entry, position }))
  .sort((a, b) => ranks.get(a.entry.term) - ranks.get(b.entry.term) || a.position - b.position)
  .map(({ entry: { term, sense, translations, hint } }) => ({
    id: [`${TARGET_LANGUAGE}-${LEARNER_LANGUAGE}`, term, sense].filter(Boolean).join('.'),
    term,
    translations,
    ...(hint ? { hint } : {}),
  }));

const pack = {
  formatVersion: 1,
  targetLanguage: TARGET_LANGUAGE,
  learnerLanguage: LEARNER_LANGUAGE,
  version: PACK_VERSION,
  title: 'English essentials for Spanish speakers',
  sources: [
    {
      kind: 'word-list',
      description: 'New General Service List 1.2: the most frequent content words, in frequency order',
      license: 'CC BY-SA 4.0',
      url: 'https://www.newgeneralservicelist.com',
      attribution: 'Browne, C., Culligan, B., & Phillips, J. New General Service List. Licensed under CC BY-SA 4.0.',
    },
    {
      kind: 'translation',
      description: 'Spanish meanings written for Lyra, drafted with Claude (Anthropic). Review status: content/packs/en-es/REVIEW.md',
      license: 'CC BY-SA 4.0',
      attribution: 'The Lyra authors',
    },
  ],
  words,
};

writeFileSync(join(packDir, 'pack.json'), `${JSON.stringify(pack, null, 2)}\n`);
console.log(`Wrote ${words.length} words to content/packs/en-es/pack.json`);
