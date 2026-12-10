import legal from '../../../legal/legal.json';

import { TERMS_URL, termsUrl } from './terms';

describe('termsUrl', () => {
  it('opens the translation for a language that has one, regional codes included', () => {
    expect(termsUrl('es')).toBe(`${legal.siteUrl}/es/terms.html`);
    expect(termsUrl('es-MX')).toBe(`${legal.siteUrl}/es/terms.html`);
  });

  it('opens the English original for any other language or none', () => {
    expect(termsUrl('de')).toBe(TERMS_URL);
    expect(termsUrl(undefined)).toBe(TERMS_URL);
  });
});
