import legal from '../../../legal/legal.json';

/**
 * The version of the terms of use and privacy policy a learner accepts: the date those pages take effect, as YYYY-MM-DD.
 * It changes together with `effectiveDate` in `legal/legal.json` (`legal/site.test.ts` checks they match).
 */
export const TERMS_VERSION = '2026-12-02';

/**
 * Where a legal page is published, in the learner's interface language when `legal/<code>/` has a translation of it
 * (listed in `legal/legal.json`), otherwise the English original. A regional code such as `es-MX` uses its base language.
 */
export function legalUrl(page: 'terms' | 'privacy', language: string | undefined): string {
  const base = language?.split('-')[0]?.toLowerCase() ?? '';
  const folder = legal.translations.includes(base) ? `${base}/` : '';
  return `${legal.siteUrl}/${folder}${page}.html`;
}

/** The youngest age that may create an account, as the pages state it. */
export const MINIMUM_AGE = legal.minimumAge;
