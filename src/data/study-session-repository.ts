import type { FinishedRun } from '@/core/contrarreloj';
import type { FinishedSession } from '@/core/session';

import type { SqlDatabase } from './sql-database';
import { timedRun } from './timed-run';
import { withWriteTransaction } from './write-transaction';

// The sessions the learner finished (`study_sessions`). Rows are only added; `uploaded_at` is set once the server has one.

interface StudySessionRow {
  id: string;
  started_at: string;
  completed_at: string;
  local_date: string;
  answers: number;
  device_id: string;
  target_language: string;
  learner_language: string;
  timed_clock: string | null;
  timed_format: string | null;
  timed_seed: string | null;
  deck_id: string | null;
}

const COLUMNS = `id, started_at, completed_at, local_date, answers, device_id, target_language, learner_language,
  timed_clock, timed_format, timed_seed, deck_id`;

const sessionFromRow = (row: StudySessionRow): FinishedSession => ({
  id: row.id,
  startedAt: row.started_at,
  completedAt: row.completed_at,
  localDate: row.local_date,
  answers: row.answers,
  deviceId: row.device_id,
  targetLanguage: row.target_language,
  learnerLanguage: row.learner_language,
  ...timedRun(row.timed_clock, row.timed_format, row.timed_seed),
  ...(row.deck_id === null ? {} : { deckId: row.deck_id }),
});

/** Adds a session. An id already stored is left as it is, so reading the same one from the server twice is harmless. */
export async function insertStudySession(db: SqlDatabase, session: FinishedSession): Promise<void> {
  const sql = `INSERT INTO study_sessions (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`;
  await db.runAsync(sql, [
    session.id,
    session.startedAt,
    session.completedAt,
    session.localDate,
    session.answers,
    session.deviceId,
    session.targetLanguage,
    session.learnerLanguage,
    session.run?.clock ?? null,
    session.run?.format ?? null,
    session.run?.seed ?? null,
    session.deckId ?? null,
  ]);
}

export function saveStudySession(db: SqlDatabase, session: FinishedSession): Promise<void> {
  return withWriteTransaction(db, () => insertStudySession(db, session));
}

/** Every local date with a finished session: the days the streak counts. `without` leaves one session out. */
export async function listStudyDates(db: SqlDatabase, without: string | null = null): Promise<Set<string>> {
  // `IS NOT NULL` keeps every row, so no session left out needs no second query.
  const rows = await db.getAllAsync<{ local_date: string }>(
    'SELECT DISTINCT local_date FROM study_sessions WHERE id IS NOT ?',
    [without],
  );
  return new Set(rows.map((row) => row.local_date));
}

/** When the path's latest finished session began (UTC, ISO 8601), or null before any. A deck session is not one. */
export async function loadLastSessionStartedAt(db: SqlDatabase): Promise<string | null> {
  const row = await db.getFirstAsync<{ last: string | null }>('SELECT MAX(started_at) AS last FROM study_sessions WHERE deck_id IS NULL', []);
  return row?.last ?? null;
}

/** How many sessions were finished on a local date. */
export async function countStudySessionsOn(db: SqlDatabase, date: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM study_sessions WHERE local_date = ?', [date]);
  return row?.n ?? 0;
}

/** The local date of every finished session, one entry per session. */
export async function listSessionDates(db: SqlDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ local_date: string }>('SELECT local_date FROM study_sessions', []);
  return rows.map((row) => row.local_date);
}

/** When the most recent sessions finished (UTC) and the local date of each, newest first. */
export async function listRecentSessionEnds(
  db: SqlDatabase,
  limit: number,
): Promise<{ localDate: string; completedAt: string }[]> {
  const rows = await db.getAllAsync<{ local_date: string; completed_at: string }>(
    'SELECT local_date, completed_at FROM study_sessions ORDER BY completed_at DESC LIMIT ?',
    [limit],
  );
  return rows.map((row) => ({ localDate: row.local_date, completedAt: row.completed_at }));
}

/** Every finished timed run: what personal records are taken from (`personalRecord`). */
export async function listFinishedRuns(db: SqlDatabase): Promise<FinishedRun[]> {
  const rows = await db.getAllAsync<StudySessionRow>(
    `SELECT ${COLUMNS} FROM study_sessions WHERE timed_clock IS NOT NULL`,
    [],
  );
  return rows.map(sessionFromRow).flatMap(({ id, run, targetLanguage, learnerLanguage }) =>
    run ? [{ id, clock: run.clock, format: run.format, targetLanguage, learnerLanguage }] : [],
  );
}

/** The oldest sessions the server has not received, at most `limit`. */
export async function listUnuploadedStudySessions(db: SqlDatabase, limit: number): Promise<FinishedSession[]> {
  const rows = await db.getAllAsync<StudySessionRow>(
    `SELECT ${COLUMNS} FROM study_sessions WHERE uploaded_at IS NULL ORDER BY completed_at, id LIMIT ?`,
    [limit],
  );
  return rows.map(sessionFromRow);
}

export async function markStudySessionsUploaded(
  db: SqlDatabase,
  ids: readonly string[],
  uploadedAt: string,
): Promise<void> {
  if (ids.length === 0) return;
  await db.runAsync(
    `UPDATE study_sessions SET uploaded_at = ? WHERE uploaded_at IS NULL AND id IN (${ids.map(() => '?').join(', ')})`,
    [uploadedAt, ...ids],
  );
}
