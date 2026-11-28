// Builds parts.txt for a pack folder from its topics.txt: `npm run build:parts -- en-es`.
// A published part is never re-cut, so this refuses to overwrite an existing parts.txt unless given --force.
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import chapterSource from './chapter-source.cjs';

const { buildParts, partsFile } = chapterSource;

const packsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'packs');
const args = process.argv.slice(2);
const force = args.includes('--force');
const folders = args.filter((arg) => arg !== '--force');
if (folders.length === 0) throw new Error('Name the pack folder, for example: npm run build:parts -- en-es');

for (const folder of folders) {
  const target = join(packsDir, folder, 'parts.txt');
  if (existsSync(target) && !force) {
    throw new Error(`content/packs/${folder}/parts.txt exists. Published parts are never re-cut; pass --force only before the pack ships.`);
  }
  const parts = buildParts(join(packsDir, folder));
  writeFileSync(target, partsFile(parts));
  for (const part of parts) console.log(`${part.id.padEnd(16)} ${String(part.words.length).padStart(2)} words  ${part.title}`);
  console.log(`Wrote ${parts.length} parts to content/packs/${folder}/parts.txt`);
}
