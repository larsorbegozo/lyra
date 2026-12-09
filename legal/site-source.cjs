// Turns the pages in legal/pages into the static site that is published for Google Play and the app's links
// (`npm run build:legal`). Every page is a fragment that starts with `<!-- title: ... -->`; {{name}} marks a value
// from legal.json, so the contact address, the controller's name and the dates are written in exactly one place.
const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

/** Replaces every {{name}} with its value. A name with no value is a typo, so it fails instead of being published. */
function fill(text, values, where) {
  return text.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!(name in values)) throw new Error(`${where} uses {{${name}}}, which has no value.`);
    return String(values[name]);
  });
}

/**
 * The pages of the site, as file name to HTML. `pages` maps a file name to its fragment; `template` is the page around
 * it (it receives `title` and `content` as well as the values of `config`).
 */
function renderSite({ config, template, pages }) {
  const site = {};
  for (const [file, source] of Object.entries(pages)) {
    const header = /^<!--\s*title:\s*(.+?)\s*-->\s*/.exec(source);
    if (!header) throw new Error(`${file} must start with <!-- title: Page title -->.`);
    const content = fill(source.slice(header[0].length), config, file);
    site[file] = fill(template, { ...config, title: header[1], content }, 'template.html');
  }
  return site;
}

/** Reads the legal folder: its config, template, pages and stylesheet. */
function readLegalFolder(folder) {
  const pagesDir = join(folder, 'pages');
  const pages = {};
  for (const file of readdirSync(pagesDir).filter((name) => name.endsWith('.html')).sort()) {
    pages[file] = readFileSync(join(pagesDir, file), 'utf8');
  }
  return {
    config: JSON.parse(readFileSync(join(folder, 'legal.json'), 'utf8')),
    template: readFileSync(join(folder, 'template.html'), 'utf8'),
    css: readFileSync(join(folder, 'style.css'), 'utf8'),
    pages,
  };
}

/**
 * Reads one translation of the site from `legal/<code>/`: its template, its pages and its own values (`legal.json`,
 * which only lists what differs from the English values, such as the written date). Its pages are served from `<code>/`.
 */
function readTranslation(folder, code, baseConfig) {
  const dir = join(folder, code);
  const pages = {};
  for (const file of readdirSync(join(dir, 'pages')).filter((name) => name.endsWith('.html')).sort()) {
    pages[file] = readFileSync(join(dir, 'pages', file), 'utf8');
  }
  return {
    config: { ...baseConfig, ...JSON.parse(readFileSync(join(dir, 'legal.json'), 'utf8')) },
    template: readFileSync(join(dir, 'template.html'), 'utf8'),
    pages,
  };
}

module.exports = { fill, renderSite, readLegalFolder, readTranslation };
