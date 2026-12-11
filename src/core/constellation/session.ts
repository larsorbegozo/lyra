import { WORD_STATES } from '../learning';
import type { WordState } from '../learning';

// What a finished session changed (design/DESIGN.md §14, Session results).

const rank = (state: WordState): number => WORD_STATES.indexOf(state);

export interface SessionGains {
  /** Words the learner met for the first time in this session. */
  newWords: number;
  /** Words they already knew that reached a higher state (for example Aprendiendo to Familiar). */
  movedUp: number;
}

/** What the session gained, from each answered word's state before and after. A word with no earlier state is new. */
export function sessionGains(
  before: ReadonlyMap<string, WordState>,
  after: ReadonlyMap<string, WordState>,
  answered: readonly string[],
): SessionGains {
  let newWords = 0;
  let movedUp = 0;
  for (const id of answered) {
    const was = before.get(id) ?? 'new';
    const now = after.get(id);
    if (was === 'new') newWords += 1;
    else if (now !== undefined && rank(now) > rank(was)) movedUp += 1;
  }
  return { newWords, movedUp };
}
