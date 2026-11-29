import legal from '../../../legal/legal.json';

/**
 * The version of the terms of use and privacy policy a learner accepts: the date those pages take effect, as YYYY-MM-DD.
 * It changes together with `effectiveDate` in `legal/legal.json` (`legal/site.test.ts` checks they match).
 */
export const TERMS_VERSION = '2026-11-29';

/** Where the pages in `legal/` are published. */
export const TERMS_URL = `${legal.siteUrl}/terms.html`;
export const PRIVACY_URL = `${legal.siteUrl}/privacy.html`;

/** The youngest age that may create an account, as the pages state it. */
export const MINIMUM_AGE = legal.minimumAge;
