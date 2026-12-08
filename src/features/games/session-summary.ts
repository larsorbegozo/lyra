import { brightestChapter, sessionGains } from '@/core/constellation';
import type { SessionGains } from '@/core/constellation';
import type { PartProgress } from '@/core/keys';
import type { PartsSky } from '@/features/constellation/parts-sky';

export interface SessionSummary extends SessionGains {
  /** How near the part this session was about is to its key. Null when there is no such part, or it can earn none. */
  toKey: PartProgress | null;
  /** Keys the session earned: the learner holds this many more than before it. */
  keysEarned: number;
  /** The session earned the learner's first key ever. */
  firstKey: boolean;
}

/**
 * What a session did, from the open parts and keys before its first answer and after its last. `answered` lists
 * the words it asked. The part is the one the session brightened most, or the part being studied when that ties (design/DESIGN.md §9).
 */
export function summarizeSession(before: PartsSky, after: PartsSky, answered: readonly string[]): SessionSummary {
  const gains = sessionGains(before.states, after.states, answered);
  // Matched by id, so a part opened between the two (none is, today, while studying) starts from no sky.
  const was = new Map(before.parts.map((part) => [part.id, part]));
  const chapter = brightestChapter(
    after.parts.map((part) => was.get(part.id)),
    after.parts,
    answered,
    after.current,
  );
  return {
    ...gains,
    toKey: after.parts[chapter]?.toKey ?? null,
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
