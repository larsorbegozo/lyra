// Builds the legal pages into legal/dist: `npm run build:legal`. Copy the folder's contents to the public site.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import siteSource from './site-source.cjs';

const { readLegalFolder, readTranslation, renderSite } = siteSource;

const folder = dirname(fileURLToPath(import.meta.url));
const out = join(folder, 'dist');
const { config, template, css, pages } = readLegalFolder(folder);
const site = renderSite({ config, template, pages });
for (const code of config.termsTranslations) {
  for (const [file, html] of Object.entries(renderSite(readTranslation(folder, code, config)))) site[`${code}/${file}`] = html;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const [file, html] of Object.entries(site)) {
  mkdirSync(dirname(join(out, file)), { recursive: true });
  writeFileSync(join(out, file), html);
}
writeFileSync(join(out, 'style.css'), css);
console.log(`Wrote ${Object.keys(site).length} pages and style.css to legal/dist`);
