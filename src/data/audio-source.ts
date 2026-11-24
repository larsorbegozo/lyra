import { BUNDLED_AUDIO } from './bundled-audio';

/**
 * Where a recording can be played from, or null when the app has none for it. A word stores the recording as a path
 * inside its pack (`audio/more.word.m4a`); this is the one place that turns it into something playable. Today every
 * recording is bundled with the app; recordings of a downloaded pack will resolve to a file on the phone here, and
 * nothing that plays audio changes.
 */
export function audioSource(packId: string, path: string | null): number | null {
  if (path === null) return null;
  return BUNDLED_AUDIO[`${packId}/${path}`] ?? null;
}
