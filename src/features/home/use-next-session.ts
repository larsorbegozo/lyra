import { useCallback } from 'react';

import { loadWaitingWork } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { countWords } from '@/data/word-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { planNextSession } from '@/features/games/session-runner';

import { returningReviews } from './returning-reviews';
import type { Returning } from './returning-reviews';

export interface NextSession {
  /** New words the next Aprender session would introduce. */
  newWords: number;
  /** Words before the start point it would check. */
  checks: number;
  /** Due reviews it would include. */
  reviews: number;
  /** Words installed, to show the size of the pack. */
  totalWords: number;
  /** When the next reviews come back, only looked up while the session would be empty. */
  returning: Returning | null;
}

/**
 * What the next Aprender session holds, from the same planning the session runner uses. Read again every time the
 * screen comes into focus, so the counts are right after a session.
 */
export function useNextSession(db: SqlDatabase): Loaded<NextSession> {
  const load = useCallback(async () => {
    const now = new Date();
    const [plan, totalWords] = await Promise.all([planNextSession(db, now), countWords(db)]);
    return {
      newWords: new Set(plan.filter((item) => item.kind === 'new').map((item) => item.wordId)).size,
      checks: plan.filter((item) => item.kind === 'check').length,
      reviews: plan.filter((item) => item.kind === 'review').length,
      totalWords,
      returning: plan.length > 0 ? null : returningReviews((await loadWaitingWork(db)).dueAts, now),
    };
  }, [db]);
  return useFocusLoad(load, 'The next session');
}
