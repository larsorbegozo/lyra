import { sessionGains, sessionReveal } from '@/core/constellation';
import type { RevealStep, SessionGains } from '@/core/constellation';
import type { PartsSky, SkyPart } from '@/features/constellation/parts-sky';

/** The part the results screen shows, and the stars of it that this session lit or brightened. */
export interface ResultsSky {
  part: SkyPart;
  steps: RevealStep[];
}

export interface SessionSummary extends SessionGains {
  /** Null when there is no part to show (none is open, or no words are installed). */
  sky: ResultsSky | null;
  /** Keys the session earned: the learner holds this many more than before it. */
  keysEarned: number;
  /** The session earned the learner's first key ever. */
  firstKey: boolean;
}

/**
 * What a session did, from the open parts and keys before its first answer and after its last. `answered` lists
 * the words it asked, in the order they were first answered: the stars brighten in that order. The part shown is the
 * one the session brightened most, or the part being studied when that ties (design/DESIGN.md §9).
 */
export function summarizeSession(before: PartsSky, after: PartsSky, answered: readonly string[]): SessionSummary {
  const gains = sessionGains(before.states, after.states, answered);
  // Matched by id, so a part opened between the two (none is, today, while studying) starts from no sky.
  const was = new Map(before.parts.map((part) => [part.id, part]));
  const { chapter, steps } = sessionReveal(
    after.parts.map((part) => was.get(part.id)),
    after.parts,
    answered,
    after.current,
  );
  const shown = after.parts[chapter];
  return {
    ...gains,
    sky: shown === undefined ? null : { part: shown, steps },
    keysEarned: Math.max(0, after.keys - before.keys),
    firstKey: before.earned === 0 && after.earned > 0,
  };
}

/**
 * The sky with the part holding `wordId` as the part being studied, which the results fall back on when the session
 * brightened nothing. Unchanged when no open part holds it.
 */
export function focusOnWord(sky: PartsSky, wordId: string | undefined): PartsSky {
  const index = sky.parts.findIndex((part) => part.entries.some((entry) => entry.word.id === wordId));
  return index === -1 ? sky : { ...sky, current: index };
}
