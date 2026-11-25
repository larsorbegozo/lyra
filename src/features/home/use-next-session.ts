import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { SqlDatabase } from '@/data/sql-database';
import { countWords } from '@/data/word-repository';
import { planNextSession } from '@/features/games/session-runner';

export type NextSession =
  | { status: 'loading' }
  | { status: 'failed' }
  | {
      status: 'ready';
      /** New words the next Aprender session would introduce. */
      newWords: number;
      /** Due reviews it would include. */
      reviews: number;
      /** Words installed, to show the size of the pack. */
      totalWords: number;
    };

/**
 * What the next Aprender session holds, from the same planning the session runner uses. Read again every time the
 * screen comes into focus, so the counts are right after a session.
 */
export function useNextSession(db: SqlDatabase): NextSession {
  const [next, setNext] = useState<NextSession>({ status: 'loading' });

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([planNextSession(db, new Date()), countWords(db)]).then(
        ([plan, totalWords]) => {
          if (!active) return;
          setNext({
            status: 'ready',
            newWords: plan.filter((item) => item.kind === 'new').length,
            reviews: plan.filter((item) => item.kind === 'review').length,
            totalWords,
          });
        },
        (error: unknown) => {
          console.error('The next session could not be planned.', error);
          if (active) setNext({ status: 'failed' });
        },
      );
      return () => {
        active = false;
      };
    }, [db]),
  );

  return next;
}
