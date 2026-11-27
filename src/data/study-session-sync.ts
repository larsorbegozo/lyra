import type { FinishedSession } from '@/core/session';

import { DOWNLOAD_PAGE_SIZE, readAfterCursor, saveCursor } from './download-cursor';
import type { FetchPage } from './download-cursor';
import { UPLOAD_BATCH_SIZE } from './event-upload';
import { serverRow } from './server-row';
import type { SqlDatabase } from './sql-database';
import { insertStudySession, listUnuploadedStudySessions, markStudySessionsUploaded } from './study-session-repository';
import { withWriteTransaction } from './write-transaction';

/** Hands finished sessions to the server and resolves once the server has them. Rejects when it could not. */
export type SendStudySessions = (sessions: readonly FinishedSession[]) => Promise<void>;

/**
 * Sends the finished sessions the server has not received, oldest first, in batches. Sending one twice is harmless (the
 * server ignores an id it already has), so a crash before marking them only means they go up again.
 */
export async function uploadPendingStudySessions(
  db: SqlDatabase,
  send: SendStudySessions,
  now: () => Date,
  batchSize: number = UPLOAD_BATCH_SIZE,
): Promise<void> {
  for (;;) {
    const batch = await listUnuploadedStudySessions(db, batchSize);
    if (batch.length === 0) return;
    await send(batch);
    await withWriteTransaction(db, () =>
      markStudySessionsUploaded(db, batch.map((session) => session.id), now().toISOString()),
    );
  }
}

/** Checks a finished session from the server before it is trusted. Throws when anything is off. */
export function parseServerStudySession(row: unknown): FinishedSession {
  const { text, whole, timestamp, localDate } = serverRow(row, 'a study session');
  return {
    id: text('id'),
    startedAt: timestamp('started_at'),
    completedAt: timestamp('completed_at'),
    localDate: localDate('local_date'),
    answers: whole('answers', 1),
    deviceId: text('device_id'),
    targetLanguage: text('target_language'),
    learnerLanguage: text('learner_language'),
  };
}

/**
 * Brings the account's finished sessions onto this phone (a new phone keeps its streak). One bad row is left out instead
 * of failing the rest; rows the phone already has stay as they are and count as uploaded.
 */
export async function restoreStudySessions(
  db: SqlDatabase,
  userId: string,
  fetchPage: FetchPage,
  now: () => Date,
  pageSize: number = DOWNLOAD_PAGE_SIZE,
): Promise<void> {
  await readAfterCursor(db, userId, 'study_sessions', fetchPage, pageSize, async (rows, cursor) => {
    const sessions = rows.flatMap((row) => {
      try {
        return [parseServerStudySession(row)];
      } catch (error) {
        console.warn('A study session from the server was left out.', error);
        return [];
      }
    });
    await withWriteTransaction(db, async () => {
      for (const session of sessions) await insertStudySession(db, session);
      await markStudySessionsUploaded(db, sessions.map((session) => session.id), now().toISOString());
      await saveCursor(db, userId, 'study_sessions', cursor);
    });
  });
}
