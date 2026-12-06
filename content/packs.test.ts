import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

import { parsePack } from '@/core/packs';
import type { Pack } from '@/core/packs';
import { importPack } from '@/data/import-pack';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';
import { splitExample } from '@/features/games/complete-sentence/round';

import { buildPack, bundledAudioModule, examplesTable, packFolders, readWordOrders } from './scripts/pack-source.cjs';

// Runs from the repository root (npm test). Every pack in content/packs must be valid and must match its sources.
const PACKS_DIR = 'content/packs';

function loadPack(folder: string): Pack {
  return parsePack(JSON.parse(readFileSync(`${PACKS_DIR}/${folder}/pack.json`, 'utf8')));
}

describe('content packs', () => {
  it('has at least one pack', () => {
    expect(packFolders(PACKS_DIR).length).toBeGreaterThan(0);
  });

  it.each(packFolders(PACKS_DIR))('%s passes the pack validator, including sources and licenses', (folder) => {
    expect(() => loadPack(folder)).not.toThrow();
  });

  it('keeps word ids unique across all packs, because words.id is the table key', () => {
    const ids = packFolders(PACKS_DIR).flatMap((folder) => loadPack(folder).words.map((w) => w.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(packFolders(PACKS_DIR))('%s installs into an empty database, and installing it again changes nothing', async (folder) => {
    const pack = loadPack(folder);
    const db = createTestDatabase();
    await migrate(db);
    await expect(importPack(db, pack, new Date('2026-02-01T09:00:00.000Z'))).resolves.toBe('imported');
    await expect(importPack(db, pack, new Date('2026-02-02T09:00:00.000Z'))).resolves.toBe('already-installed');
    const count = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM words WHERE deleted_at IS NULL', []);
    expect(count?.n).toBe(pack.words.length);
  });

  it.each(packFolders(PACKS_DIR))('%s: pack.json is what its glosses and metadata build, so run `npm run build:pack` after editing them', (folder) => {
    expect(JSON.parse(readFileSync(`${PACKS_DIR}/${folder}/pack.json`, 'utf8'))).toEqual(buildPack(`${PACKS_DIR}/${folder}`));
  });

  it.each(packFolders(PACKS_DIR))('%s: EXAMPLES.md is the table of its pack, so run `npm run build:pack` after editing', (folder) => {
    expect(readFileSync(`${PACKS_DIR}/${folder}/EXAMPLES.md`, 'utf8')).toBe(examplesTable(loadPack(folder)));
  });

  it('has every recording a word points to, so nothing is missing at runtime', () => {
    for (const folder of packFolders(PACKS_DIR)) {
      for (const word of loadPack(folder).words) {
        for (const path of [word.audio, word.exampleAudio, word.exampleSlowAudio]) {
          if (path !== undefined) expect(existsSync(`${PACKS_DIR}/${folder}/${path}`)).toBe(true);
        }
      }
    }
  });

  it('src/data/bundled-audio.ts lists the recordings of every pack, so run `npm run build:pack` after adding audio', () => {
    expect(readFileSync('src/data/bundled-audio.ts', 'utf8')).toBe(bundledAudioModule(PACKS_DIR));
  });

  it.each(packFolders(PACKS_DIR))('%s: no definition says its word or a translation of it, runs long or repeats', (folder) => {
    const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
    const defined = loadPack(folder).words.filter((word) => word.definition !== undefined);
    const givenAway = defined.filter((word) => {
      const said = ` ${wordsOf(word.definition ?? '').join(' ')} `;
      return [word.term, ...word.translations].some((answer) => said.includes(` ${wordsOf(answer).join(' ')} `));
    });
    expect(givenAway.map((word) => word.id)).toEqual([]);
    expect(defined.filter((word) => wordsOf(word.definition ?? '').length > 12).map((word) => word.id)).toEqual([]);
    expect(new Set(defined.map((word) => word.definition)).size).toBe(defined.length);
  });

  it('names each folder after its language pair', () => {
    for (const folder of packFolders(PACKS_DIR)) {
      const pack = loadPack(folder);
      expect(folder).toBe(`${pack.targetLanguage}-${pack.learnerLanguage}`);
    }
  });
});

// Facts about the first pack's content, not about how packs work.
describe('en-es pack', () => {
  const pack = loadPack('en-es');

  it('is a first pack of a few hundred words', () => {
    expect(pack.words.length).toBeGreaterThanOrEqual(300);
    expect(pack.words.length).toBeLessThanOrEqual(800);
  });

  it('gives every sense of a repeated word its own id, ending in the sense name', () => {
    const repeated = pack.words.filter((w) => pack.words.filter((o) => o.term === w.term).length > 1);
    expect(repeated.length).toBeGreaterThan(0);
    for (const word of repeated) expect(word.id).toMatch(new RegExp(`^en-es\\.${word.term}\\.[a-z]+$`));
  });

  it('keeps regional variants inside one word, so any of them is accepted', () => {
    const car = pack.words.find((w) => w.id === 'en-es.car');
    expect(car?.translations).toEqual(['coche', 'carro', 'auto']);
  });

  it('defines the first 50 words for Elige la palabra', () => {
    expect(pack.words.filter((word) => word.definition !== undefined).length).toBeGreaterThanOrEqual(50);
  });

  it('gives every word an example that ends like a sentence and has a translation', () => {
    for (const word of pack.words) {
      expect(word.example).toBeDefined();
      expect(word.example).toMatch(/[.?!]$/);
      expect(word.exampleTranslation).toMatch(/[.?!]$/);
    }
  });

  it('uses each word in its example exactly as it is taught, not another tense or a plural', () => {
    const missing = pack.words.filter((word) => splitExample(word.example ?? '', word.term) === null);
    expect(missing.map((word) => word.id)).toEqual([]);
  });

  it('has a recording of every term and every example sentence', () => {
    for (const word of pack.words) {
      expect(word.audio).toBe(`audio/${word.id.slice('en-es.'.length).replaceAll('.', '_')}.word.m4a`);
      expect(word.exampleAudio).toBe(`audio/${word.id.slice('en-es.'.length).replaceAll('.', '_')}.sentence.m4a`);
      expect(word.exampleSlowAudio).toBe(`audio/${word.id.slice('en-es.'.length).replaceAll('.', '_')}.slow.m4a`);
    }
  });

  it('names every verb, and only verbs, as "to ..."', () => {
    for (const word of loadPack('en-es').words) {
      expect(word.citationForm).toBe(word.partOfSpeech === 'verb' ? `to ${word.term}` : undefined);
    }
  });

  it('says the part of speech of every word', () => {
    expect(loadPack('en-es').words.filter((word) => word.partOfSpeech === undefined)).toEqual([]);
  });

  it('writes every hint with a capital first letter', () => {
    for (const word of pack.words) {
      if (word.hint !== undefined) expect(word.hint).toMatch(/^\p{Lu}/u);
    }
  });
});

describe('word-order.txt', () => {
  const fileWith = (text: string): string => {
    const path = `${mkdtempSync(`${tmpdir()}/word-order-`)}/word-order.txt`;
    writeFileSync(path, text);
    return path;
  };

  it('reads each checked example, skipping comments and blank lines', () => {
    const orders = readWordOrders(fileWith('# checked\nen-es.stand | free\n\nen-es.man | one\n'));
    expect([...orders]).toEqual([
      ['en-es.stand', 'free'],
      ['en-es.man', 'one'],
    ]);
  });

  it('checks nothing when the file is missing', () => {
    expect(readWordOrders(`${tmpdir()}/no-such-folder/word-order.txt`).size).toBe(0);
  });

  it('refuses an unknown verdict and a word checked twice', () => {
    expect(() => readWordOrders(fileWith('en-es.man | two\n'))).toThrow('word-order.txt line 1: expected "word id | one|free"');
    expect(() => readWordOrders(fileWith('en-es.man | one\nen-es.man | free\n'))).toThrow('line 2: "en-es.man" is listed twice');
  });
});
