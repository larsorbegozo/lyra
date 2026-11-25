// Builds chapters.txt for a pack folder from its topics.txt: `npm run build:chapters -- en-es`.
// A published level is never re-cut, so this refuses to overwrite an existing chapters.txt unless given --force.
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import chapterSource from './chapter-source.cjs';

const { buildChapters, chaptersFile } = chapterSource;

const packsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'packs');
const args = process.argv.slice(2);
const force = args.includes('--force');
const folders = args.filter((arg) => arg !== '--force');
if (folders.length === 0) throw new Error('Name the pack folder, for example: npm run build:chapters -- en-es');

for (const folder of folders) {
  const target = join(packsDir, folder, 'chapters.txt');
  if (existsSync(target) && !force) {
    throw new Error(`content/packs/${folder}/chapters.txt exists. Published levels are never re-cut; pass --force only before the pack ships.`);
  }
  const chapters = buildChapters(join(packsDir, folder));
  writeFileSync(target, chaptersFile(chapters));
  for (const chapter of chapters) console.log(`${chapter.id.padEnd(16)} ${String(chapter.words.length).padStart(2)} words  ${chapter.title}`);
  console.log(`Wrote ${chapters.length} chapters to content/packs/${folder}/chapters.txt`);
}
