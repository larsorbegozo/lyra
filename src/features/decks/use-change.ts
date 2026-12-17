import { useCallback, useRef, useState } from 'react';

import type { SqlDatabase } from '@/data/sql-database';
import { useDatabase } from '@/features/startup/database-provider';
import { requestSync } from '@/features/sync/syncer';

/**
 * Runs one change to the learner's decks at a time (a double tap must not add a card twice) and asks for a sync after it.
 * `failed` is true when the last one could not be stored.
 */
export function useChange() {
  const { db } = useDatabase();
  const running = useRef(false);
  const [failed, setFailed] = useState(false);
  const change = useCallback(
    async (write: (db: SqlDatabase) => Promise<void>) => {
      if (running.current) return;
      running.current = true;
      setFailed(false);
      try {
        await write(db);
        requestSync();
      } catch (error) {
        console.error('A change to a deck could not be stored.', error);
        setFailed(true);
      } finally {
        running.current = false;
      }
    },
    [db],
  );
  return { change, failed };
}
