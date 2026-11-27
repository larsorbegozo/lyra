import { DEFAULT_REMINDER_TIME, learnedTime, planReminders } from '@/core/reminder';
import type { Reminder } from '@/core/reminder';
import { loadWaitingWork } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { listRecentSessionEnds, listStudyDates } from '@/data/study-session-repository';

/** More than enough finished sessions to cover the days the learned time looks at. */
const RECENT_SESSIONS = 200;

/** The time the learner usually studies, on this phone's clock, or null before there is enough to say. */
export async function loadLearnedTime(db: SqlDatabase): Promise<number | null> {
  const ends = await listRecentSessionEnds(db, RECENT_SESSIONS);
  return learnedTime(
    ends.map(({ localDate, completedAt }) => {
      const at = new Date(completedAt);
      return { localDate, minutes: at.getHours() * 60 + at.getMinutes() };
    }),
  );
}

/** The coming week's reminders at `chosenTime`, or at the automatic time when it is null. */
export async function loadReminderPlan(db: SqlDatabase, chosenTime: number | null, now: Date): Promise<Reminder[]> {
  const [time, studiedDates, waiting] = await Promise.all([
    chosenTime ?? loadLearnedTime(db).then((learned) => learned ?? DEFAULT_REMINDER_TIME),
    listStudyDates(db),
    loadWaitingWork(db),
  ]);
  return planReminders({ now, time, studiedDates, ...waiting });
}
