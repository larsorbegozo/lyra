import type { FinishedSession } from '@/core/session';

import type { DownloadCursor, FetchPage } from './download-cursor';
import { migrate } from './migrate';
import type { SqlDatabase } from './sql-database';
import { listUnuploadedStudySessions, saveStudySession } from './study-session-repository';
import { parseServerStudySession, restoreStudySessions, uploadPendingStudySessions } from './study-session-sync';
import { createTestDatabase } from './test-database';

async function empty(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

const session = (id: string, localDate: string): FinishedSession => ({
  id,
  startedAt: `${localDate}T10:00:00.000Z`,
  completedAt: `${localDate}T10:05:00.000Z`,
  localDate,
  answers: 10,
  deviceId: 'device-a',
  targetLanguage: 'en',
  learnerLanguage: 'es',
});

/** A row as the server sends it. */
const serverRow = (s: FinishedSession) => ({
  id: s.id,
  started_at: s.startedAt.replace('Z', '+00:00'),
  completed_at: s.completedAt.replace('Z', '+00:00'),
  local_date: s.localDate,
  answers: s.answers,
  device_id: s.deviceId,
  target_language: s.targetLanguage,
  learner_language: s.learnerLanguage,
  received_at: `${s.localDate}T11:00:00.000000+00:00`,
});

const clock = () => new Date('2026-03-01T00:00:00.000Z');

/** A server holding `rows` in the order it received them. */
function server(rows: readonly { id: string }[]) {
  const asked: (DownloadCursor | null)[] = [];
  const fetchPage: FetchPage = async (after, limit) => {
    asked.push(after);
    const from = after === null ? 0 : rows.findIndex((row) => row.id === after.rowId) + 1;
    return rows.slice(from, from + limit);
  };
  return { fetchPage, asked };
}

const stored = (db: SqlDatabase) => db.getAllAsync('SELECT id FROM study_sessions ORDER BY id', []);

describe('study sessions', () => {
  it('uploads in batches what the server does not have, once', async () => {
    const db = await empty();
    for (const id of ['a', 'b', 'c']) await saveStudySession(db, session(id, '2026-02-01'));
    const send = jest.fn(() => Promise.resolve());
    await uploadPendingStudySessions(db, send, clock, 2);
    await uploadPendingStudySessions(db, send, clock, 2);
    expect(send).toHaveBeenCalledTimes(2);
    expect(await listUnuploadedStudySessions(db, 10)).toEqual([]);
  });

  it('keeps them waiting when the server does not take them', async () => {
    const db = await empty();
    await saveStudySession(db, session('a', '2026-02-01'));
    await expect(uploadPendingStudySessions(db, () => Promise.reject(new Error('offline')), clock)).rejects.toThrow(
      'offline',
    );
    expect(await listUnuploadedStudySessions(db, 10)).toHaveLength(1);
  });

  it('restores every page, counts them as uploaded, and next time asks only for newer ones', async () => {
    const db = await empty();
    const rows = ['2026-02-01', '2026-02-02', '2026-02-03'].map((date, i) => serverRow(session(`s${i}`, date)));
    const remote = server(rows);

    await restoreStudySessions(db, 'u1', remote.fetchPage, clock, 2);
    await restoreStudySessions(db, 'u1', remote.fetchPage, clock, 2);

    expect(await stored(db)).toEqual([{ id: 's0' }, { id: 's1' }, { id: 's2' }]);
    expect(await listUnuploadedStudySessions(db, 10)).toEqual([]);
    expect(remote.asked.at(-1)).toEqual({ receivedAt: rows[2].received_at, rowId: 's2' });
  });

  it('leaves a bad row out and keeps the rest', async () => {
    const db = await empty();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const rows = [{ ...serverRow(session('bad', '2026-02-01')), answers: 0 }, serverRow(session('good', '2026-02-02'))];
    await restoreStudySessions(db, 'u1', server(rows).fetchPage, clock);
    expect(await stored(db)).toEqual([{ id: 'good' }]);
    warn.mockRestore();
  });

  it('reads a server row back as this phone wrote it', () => {
    expect(parseServerStudySession(serverRow(session('a', '2026-02-01')))).toEqual(session('a', '2026-02-01'));
  });
});
