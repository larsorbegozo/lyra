import legal from '../../../legal/legal.json';

/**
 * The version of the terms of use and privacy policy a learner accepts: the date those pages take effect, as YYYY-MM-DD.
 * It changes together with `effectiveDate` in `legal/legal.json` (`legal/site.test.ts` checks they match).
 */
export const TERMS_VERSION = '2026-12-02';

/** Where the pages in `legal/` are published. */
export const TERMS_URL = `${legal.siteUrl}/terms.html`;

/**
 * The terms in the learner's interface language when `legal/<code>/` has a translation of them (listed in
 * `legal/legal.json`), otherwise the English original. A regional code such as `es-MX` uses its base language.
 */
export function termsUrl(language: string | undefined): string {
  const base = language?.split('-')[0]?.toLowerCase() ?? '';
  return legal.termsTranslations.includes(base) ? `${legal.siteUrl}/${base}/terms.html` : TERMS_URL;
}
export const PRIVACY_URL = `${legal.siteUrl}/privacy.html`;

/** The youngest age that may create an account, as the pages state it. */
export const MINIMUM_AGE = legal.minimumAge;
