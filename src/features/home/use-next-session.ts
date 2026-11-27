import { useCallback } from 'react';

import type { SqlDatabase } from '@/data/sql-database';
import { countWords } from '@/data/word-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { planNextSession } from '@/features/games/session-runner';

export interface NextSession {
  /** New words the next Aprender session would introduce. */
  newWords: number;
  /** Words before the start point it would check. */
  checks: number;
  /** Due reviews it would include. */
  reviews: number;
  /** Words installed, to show the size of the pack. */
  totalWords: number;
}

/**
 * What the next Aprender session holds, from the same planning the session runner uses. Read again every time the
 * screen comes into focus, so the counts are right after a session.
 */
export function useNextSession(db: SqlDatabase): Loaded<NextSession> {
  const load = useCallback(async () => {
    const [plan, totalWords] = await Promise.all([planNextSession(db, new Date()), countWords(db)]);
    return {
      newWords: plan.filter((item) => item.kind === 'new').length,
      checks: plan.filter((item) => item.kind === 'check').length,
      reviews: plan.filter((item) => item.kind === 'review').length,
      totalWords,
    };
  }, [db]);
  return useFocusLoad(load, 'The next session');
}
