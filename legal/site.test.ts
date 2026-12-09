import { TERMS_VERSION } from '../src/features/auth/terms';
import es from '../src/i18n/locales/es/common.json';

import { fill, readLegalFolder, readTranslation, renderSite } from './site-source.cjs';

// Runs from the repository root (npm test). The legal pages are published for Google Play, so they must build cleanly,
// link to each other, and keep saying who is responsible and how to reach them.
const folder = readLegalFolder('legal');
const site = renderSite({ config: folder.config, template: folder.template, pages: folder.pages });
const { controllerName, contactEmail, effectiveDate, minimumAge } = folder.config;

describe('legal pages', () => {
  it('has the pages Google Play and the app link to', () => {
    expect(Object.keys(site).sort()).toEqual(['delete-account.html', 'index.html', 'privacy.html', 'terms.html']);
  });

  it.each(Object.keys(site))('%s has no placeholder left and is a complete English page', (file) => {
    const html = site[file] ?? '';
    expect(html).not.toMatch(/\{\{|\}\}/);
    expect(html).toContain('<html lang="en">');
    expect(html).toMatch(/<title>[^<]+ · [^<]+<\/title>/);
    expect(html).toContain('<h1>');
  });

  it.each(Object.keys(site))('%s only links to pages that exist', (file) => {
    const targets = [...(site[file] ?? '').matchAll(/href="([^"#:]+)"/g)].map((match) => match[1] ?? '');
    for (const target of targets) {
      expect([...Object.keys(site), 'style.css']).toContain(target);
    }
  });

  it.each(['privacy.html', 'terms.html', 'delete-account.html'])('%s says who is responsible and how to reach them', (file) => {
    const html = site[file] ?? '';
    expect(html).toContain(String(controllerName));
    expect(html).toContain(String(contactEmail));
    expect(html).toContain(String(effectiveDate));
  });

  it('takes effect on the date the app records as the accepted version', () => {
    const written = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    expect(written.format(new Date(TERMS_VERSION))).toBe(effectiveDate);
  });

  it('names every company that receives data in the privacy policy', () => {
    const html = site['privacy.html'] ?? '';
    for (const company of ['Supabase', 'Zoho', 'Google Play']) expect(html).toContain(company);
  });

  it('states the minimum age in the privacy policy and the terms', () => {
    for (const file of ['privacy.html', 'terms.html']) {
      expect(site[file]).toContain(`${minimumAge} `);
    }
  });

  it('names the buttons of the in-app deletion flow with the words the app shows', () => {
    const steps = [es.account.title, es.account.delete, es.deleteAccount.sendCode, es.deleteAccount.confirm];
    for (const file of ['privacy.html', 'delete-account.html']) {
      const html = site[file] ?? '';
      expect(html).toContain(es.account.title);
      expect(html).toContain(es.account.delete);
    }
    const page = site['delete-account.html'] ?? '';
    for (const step of steps) expect(page).toContain(step);
  });
});

describe('Spanish terms of use', () => {
  const spanish = renderSite(readTranslation('legal', 'es', folder.config));
  const page = spanish['terms.html'] ?? '';

  it('builds a complete Spanish page with no placeholder left', () => {
    expect(Object.keys(spanish)).toEqual(['terms.html']);
    expect(page).not.toMatch(/\{\{|\}\}/);
    expect(page).toContain('<html lang="es">');
    expect(page).toContain('<h1>Términos de uso</h1>');
  });

  it('only links to files that exist, counting the English pages one folder up', () => {
    const published = [...Object.keys(site), 'style.css', ...Object.keys(spanish).map((file) => `es/${file}`)];
    const targets = [...page.matchAll(/href="([^"#:]+)"/g)].map((match) => match[1] ?? '');
    for (const target of targets) expect(published).toContain(target.startsWith('../') ? target.slice(3) : `es/${target}`);
  });

  it('says who is responsible, how to reach them and the same age and date as the English terms', () => {
    expect(page).toContain(String(controllerName));
    expect(page).toContain(String(contactEmail));
    expect(page).toContain(`${minimumAge} años`);
    const written = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    expect(page).toContain(written.format(new Date(TERMS_VERSION)));
  });

  it('keeps the same numbered sections as the English terms', () => {
    const numbers = (html: string) => [...html.matchAll(/<h2>(\d+)\./g)].map((match) => match[1]);
    expect(numbers(page)).toEqual(numbers(site['terms.html'] ?? ''));
  });
});

describe('renderSite', () => {
  it('fails on a {{name}} that has no value instead of publishing it', () => {
    expect(() => fill('Hello {{nobody}}', { a: 1 }, 'page.html')).toThrow('{{nobody}}');
  });

  it('fails on a page without a title', () => {
    expect(() => renderSite({ config: {}, template: '{{title}}{{content}}', pages: { 'a.html': '<h1>x</h1>' } })).toThrow(
      'must start with',
    );
  });
});
