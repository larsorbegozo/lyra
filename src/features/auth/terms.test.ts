import legal from '../../../legal/legal.json';

import { legalUrl } from './terms';

describe('legalUrl', () => {
  it('opens the translation for a language that has one, regional codes included', () => {
    expect(legalUrl('terms', 'es')).toBe(`${legal.siteUrl}/es/terms.html`);
    expect(legalUrl('privacy', 'es-MX')).toBe(`${legal.siteUrl}/es/privacy.html`);
  });

  it('opens the English original for any other language or none', () => {
    expect(legalUrl('terms', 'de')).toBe(`${legal.siteUrl}/terms.html`);
    expect(legalUrl('privacy', undefined)).toBe(`${legal.siteUrl}/privacy.html`);
  });
});
