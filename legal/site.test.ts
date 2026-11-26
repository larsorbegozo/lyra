import { fill, readLegalFolder, renderSite } from './site-source.cjs';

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

  it('names every company that receives data in the privacy policy', () => {
    const html = site['privacy.html'] ?? '';
    for (const company of ['Supabase', 'Zoho', 'Google Play']) expect(html).toContain(company);
  });

  it('states the minimum age in the privacy policy and the terms', () => {
    for (const file of ['privacy.html', 'terms.html']) {
      expect(site[file]).toContain(`${minimumAge} `);
    }
  });

  it('tells a learner how to delete the account in the app, with the app\'s own words', () => {
    const html = site['delete-account.html'] ?? '';
    expect(html).toContain('Borrar cuenta');
    expect(html).toContain('Cuenta');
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
