import { useCallback } from 'react';

import { loadWaitingWork } from '@/data/session-candidates';
import { loadKeyMarks } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { useReloadableFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { loadKeyList } from '@/features/groups/key-list';
import type { KeyList, NextKey } from '@/features/groups/key-list';
import type { KeyMarks } from '@/data/settings-repository';

/** What Home says about keys (design/DESIGN.md §9, Making keys visible). */
export interface HomeKeys {
  keys: number;
  earned: number;
  next: NextKey | null;
  /** The chip shows: there is a key to hold or to earn. */
  chip: boolean;
  /** A key is held that the learner has not looked at since it was earned: the chip is gold. */
  fresh: boolean;
  /** What Aprender says when no open part has a word left to meet, or null while it has some. */
  noNewWords: { kind: 'open' } | { kind: 'finish'; next: NextKey } | null;
  /** The notice under Aprender: a key waits, it was not hidden since, and Aprender does not already say so. */
  notice: boolean;
}

export function homeKeysOf(list: KeyList, marks: KeyMarks, hasNewWords: boolean): HomeKeys {
  const { keys, earned, next, freePicks } = list;
  const canOpen = keys > 0 || freePicks > 0;
  const noNewWords = hasNewWords
    ? null
    : canOpen
      ? ({ kind: 'open' } as const)
      : next !== null
        ? ({ kind: 'finish', next } as const)
        : null;
  return {
    keys,
    earned,
    next,
    chip: keys > 0 || next !== null,
    fresh: keys > 0 && earned > marks.seen,
    noNewWords,
    notice: keys > 0 && earned > marks.hidden && hasNewWords,
  };
}

/** Home's keys, read again each time Home comes into view; the second value reads them again (after hiding the notice). */
export function useHomeKeys(db: SqlDatabase): [Loaded<HomeKeys>, () => Promise<void>] {
  const load = useCallback(async () => {
    const [list, marks, { hasNewWords }] = await Promise.all([loadKeyList(db), loadKeyMarks(db), loadWaitingWork(db)]);
    return homeKeysOf(list, marks, hasNewWords);
  }, [db]);
  return useReloadableFocusLoad(load, 'The keys');
}
