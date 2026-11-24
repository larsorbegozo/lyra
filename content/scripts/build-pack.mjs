// Builds pack.json for every pack folder in content/packs (or only the folders named as arguments).
// Run with `npm run build:pack`, or `npm run build:pack -- en-es`. The result is checked by content/packs.test.ts.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import packSource from './pack-source.cjs';

const { buildPack, bundledAudioModule, examplesTable, packFolders } = packSource;

const packsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'packs');
const audioModulePath = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'data', 'bundled-audio.ts');
const requested = process.argv.slice(2);
const folders = requested.length > 0 ? requested : packFolders(packsDir);

for (const folder of folders) {
  const pack = buildPack(join(packsDir, folder));
  writeFileSync(join(packsDir, folder, 'pack.json'), `${JSON.stringify(pack, null, 2)}\n`);
  writeFileSync(join(packsDir, folder, 'EXAMPLES.md'), examplesTable(pack));
  console.log(`Wrote ${pack.words.length} words to content/packs/${folder}/pack.json`);
}

// The table of bundled recordings covers every pack, so it is rebuilt from all of them, not only the requested folders.
writeFileSync(audioModulePath, bundledAudioModule(packsDir));
console.log('Wrote src/data/bundled-audio.ts');
