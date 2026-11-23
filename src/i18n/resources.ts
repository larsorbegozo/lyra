import common from './locales/es/common.json';

// The interface languages the app ships, and the one used when the phone's language is not among them.
// This file is the only place that lists them; everything else reads these exports.
// Adding an interface language: add `locales/<code>/common.json` with the same keys, then add it here.
export const resources = {
  es: { common },
} as const;

export const defaultNS = 'common';
export const fallbackLanguage = 'es';
export const supportedLanguages = Object.keys(resources);
