import { readFileSync } from 'node:fs';

import { parsePack } from '@/core/packs';
import type { Pack } from '@/core/packs';
import { importPack } from '@/data/import-pack';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';

import { buildPack, examplesTable, packFolders } from './scripts/pack-source.cjs';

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
    expect(pack.words.length).toBeLessThanOrEqual(500);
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

  it('gives every word an example that ends like a sentence and has a translation', () => {
    for (const word of pack.words) {
      expect(word.example).toBeDefined();
      expect(word.example).toMatch(/[.?!]$/);
      expect(word.exampleTranslation).toMatch(/[.?!]$/);
    }
  });

  it('writes every hint with a capital first letter', () => {
    for (const word of pack.words) {
      if (word.hint !== undefined) expect(word.hint).toMatch(/^\p{Lu}/u);
    }
  });
});
