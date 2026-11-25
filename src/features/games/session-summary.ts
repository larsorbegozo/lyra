import { sessionGains, sessionReveal } from '@/core/constellation';
import type { RevealStep, SessionGains } from '@/core/constellation';
import type { WordState } from '@/core/learning';
import type { Sky, SkyChapter } from '@/features/constellation/sky';

/** The constellation the results screen shows, and the stars of it that this session lit or brightened. */
export interface ResultsSky {
  chapter: SkyChapter;
  steps: RevealStep[];
}

export interface SessionSummary extends SessionGains {
  /** Null when the sky has no chapter to show (no words are installed). */
  sky: ResultsSky | null;
}

const statesOf = (sky: Sky): Map<string, WordState> =>
  new Map(sky.chapters.flatMap((chapter) => chapter.entries.map(({ word, state }) => [word.id, state] as const)));

/**
 * What a session did, from the sky before its first answer and after its last. `answered` lists the words it asked, in the
 * order they were first answered: the stars brighten in that order.
 */
export function summarizeSession(before: Sky, after: Sky, answered: readonly string[]): SessionSummary {
  const gains = sessionGains(statesOf(before), statesOf(after), answered);
  const { chapter, steps } = sessionReveal(before.chapters, after.chapters, answered, after.current);
  const shown = after.chapters[chapter];
  return { ...gains, sky: shown === undefined ? null : { chapter: shown, steps } };
}
