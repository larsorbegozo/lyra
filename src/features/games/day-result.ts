import { streakMoment, weekOf } from '@/core/stats';
import type { StreakMoment, WeekDay } from '@/core/stats';
import type { FinishedSession } from '@/core/session';
import type { SqlDatabase } from '@/data/sql-database';
import { listStudyDates } from '@/data/study-session-repository';

/** What the results say about the day a session counted (design/DESIGN.md §14, "Streak and goal on the results"). */
export interface DayResult {
  streak: StreakMoment;
  /** The week of the session's day, that day counted. */
  week: WeekDay[];
  /** This session is the first of its day to finish: the day was not counted before it. */
  firstOfDay: boolean;
}

export async function loadDayResult(db: SqlDatabase, session: FinishedSession): Promise<DayResult> {
  const datesBefore = await listStudyDates(db, session.id);
  return {
    streak: streakMoment(datesBefore, session.localDate),
    firstOfDay: !datesBefore.has(session.localDate),
    week: weekOf(new Set([...datesBefore, session.localDate]), session.localDate),
  };
}
