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

/** `lemma | meaning ; meaning` per line; `#` starts a comment. */
function readGlosses() {
  const glosses = new Map();
  const lines = readFileSync(join(packDir, 'glosses.txt'), 'utf8').split(/\r?\n/);
  lines.forEach((line, index) => {
    if (line.trim() === '' || line.startsWith('#')) return;
    const [lemma, meanings, ...extra] = line.split(' | ');
    const translations = (meanings ?? '').split(' ; ').map((m) => m.trim()).filter(Boolean);
    if (!lemma || extra.length > 0 || translations.length === 0) {
      throw new Error(`glosses.txt line ${index + 1}: expected "lemma | meaning ; meaning"`);
    }
    if (glosses.has(lemma.trim())) throw new Error(`glosses.txt line ${index + 1}: duplicate word "${lemma}"`);
    glosses.set(lemma.trim(), translations);
  });
  return glosses;
}

const ranks = readNgslRanks();
const glosses = readGlosses();

for (const lemma of glosses.keys()) {
  if (!ranks.has(lemma)) throw new Error(`"${lemma}" is not in the NGSL list, so its license is unknown. Remove it.`);
}

const words = [...glosses.keys()]
  .sort((a, b) => ranks.get(a) - ranks.get(b))
  .map((lemma) => ({ id: `${TARGET_LANGUAGE}-${LEARNER_LANGUAGE}.${lemma}`, term: lemma, translations: glosses.get(lemma) }));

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
