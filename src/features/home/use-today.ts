import { useCallback } from 'react';

import { streaks, studyAnswersOn } from '@/core/stats';
import type { DailyGoal } from '@/core/stats';
import { localDateOf } from '@/core/time/local-date';
import { listEventsOfDate } from '@/data/review-repository';
import { loadDailyGoal } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listStudyDates } from '@/data/study-session-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';

export interface Today {
  /** Null before the first finished session: there is no streak to show yet. */
  streak: { days: number; countsToday: boolean } | null;
  goal: DailyGoal;
  /** Study answers given today. */
  answered: number;
}

/** Today's streak and daily goal, derived from finished sessions and answers each time Home comes into focus. */
export function useToday(db: SqlDatabase): Loaded<Today> {
  const load = useCallback(async () => {
    const today = localDateOf(new Date());
    const [dates, events, goal] = await Promise.all([
      listStudyDates(db),
      listEventsOfDate(db, today),
      loadDailyGoal(db),
    ]);
    return {
      streak: dates.size === 0 ? null : { days: streaks(dates, today).current, countsToday: dates.has(today) },
      goal,
      answered: studyAnswersOn(events, today),
    };
  }, [db]);
  return useFocusLoad(load, "Today's progress");
}
