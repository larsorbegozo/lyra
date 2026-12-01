import { streakMoment, studyAnswersOn, weekOf } from '@/core/stats';
import type { StreakMoment, WeekDay } from '@/core/stats';
import type { FinishedSession } from '@/core/session';
import { listEventsOfDate } from '@/data/review-repository';
import { loadDailyGoal } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listStudyDates } from '@/data/study-session-repository';

/** What the results say about the day a session counted (design/DESIGN.md §14, "Streak and goal on the results"). */
export interface DayResult {
  streak: StreakMoment;
  /** The week of the session's day, that day counted. */
  week: WeekDay[];
  /** This session is the first of its day to finish: the day was not counted before it. */
  firstOfDay: boolean;
  /** This session is the one that reached the daily goal. */
  goalReached: boolean;
}

export async function loadDayResult(db: SqlDatabase, session: FinishedSession): Promise<DayResult> {
  const [datesBefore, events, goal] = await Promise.all([
    listStudyDates(db, session.id),
    listEventsOfDate(db, session.localDate),
    loadDailyGoal(db),
  ]);
  const answered = studyAnswersOn(events, session.localDate);
  // What this session added to that count, read from its events: `session.answers` also counts unrated practice.
  const own = studyAnswersOn(
    events.filter(
      (event) =>
        event.deviceId === session.deviceId &&
        event.answeredAt >= session.startedAt &&
        event.answeredAt <= session.completedAt,
    ),
    session.localDate,
  );
  return {
    streak: streakMoment(datesBefore, session.localDate),
    firstOfDay: !datesBefore.has(session.localDate),
    week: weekOf(new Set([...datesBefore, session.localDate]), session.localDate),
    goalReached: answered >= goal && answered - own < goal,
  };
}
