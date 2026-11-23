/**
 * Chooses the interface language: the first of the phone's preferred languages (BCP 47 tags, most preferred first)
 * that the app supports, matching a regional tag such as "es-MX" to its base language "es". Falls back otherwise.
 */
export function pickLanguage(deviceTags: readonly string[], supported: readonly string[], fallback: string): string {
  for (const tag of deviceTags) {
    const base = tag.split('-')[0].toLowerCase();
    if (supported.includes(base)) return base;
  }
  return fallback;
}
