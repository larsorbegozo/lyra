import type { ReviewEvent } from '@/core/learning';
import type { FinishedSession } from '@/core/session';

import { parseServerEvent } from './event-download';
import { migrate } from './migrate';
import { listReviewEvents, listRunAnswers, saveUnratedAnswer } from './review-repository';
import { listFinishedRuns, listUnuploadedStudySessions, saveStudySession } from './study-session-repository';
import { parseServerStudySession } from './study-session-sync';
import { createTestDatabase } from './test-database';

const answer: ReviewEvent = {
  id: 'e1',
  wordId: 'w1',
  exerciseType: 'format-a',
  rating: null,
  correct: true,
  hintsUsed: 0,
  responseTimeMs: 900,
  answeredAt: '2026-03-01T10:00:00.000Z',
  localDate: '2026-03-01',
  deviceId: 'd1',
  targetLanguage: 'de',
  learnerLanguage: 'fr',
  packVersion: 1,
};

const session: FinishedSession = {
  id: 'r1',
  startedAt: '2026-03-01T09:59:00.000Z',
  completedAt: '2026-03-01T10:00:00.000Z',
  localDate: '2026-03-01',
  answers: 2,
  deviceId: 'd1',
  targetLanguage: 'de',
  learnerLanguage: 'fr',
};
const run: FinishedSession = { ...session, run: { clock: 'refill', format: 'format-a', seed: 's1' } };

const serverSession = {
  id: 'r1',
  started_at: session.startedAt,
  completed_at: session.completedAt,
  local_date: session.localDate,
  answers: 2,
  device_id: 'd1',
  target_language: 'de',
  learner_language: 'fr',
};

async function database() {
  const db = createTestDatabase();
  await migrate(db);
  await db.execAsync(`
    INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
      VALUES ('pack-1', 'de', 'fr', 1, 'Starter', '[]', '2026-01-01T00:00:00.000Z');
    INSERT INTO words (id, pack_id, term, translations) VALUES ('w1', 'pack-1', 'Hund', '["chien"]');
  `);
  return db;
}

describe('timed runs on the phone', () => {
  it('keeps the run of an answer, and none on other answers', async () => {
    const db = await database();
    await saveUnratedAnswer(db, { ...answer, runId: 'r1' });
    await saveUnratedAnswer(db, { ...answer, id: 'e2', correct: false });

    const [first, second] = await listReviewEvents(db);
    expect(first?.runId).toBe('r1');
    expect(second).not.toHaveProperty('runId');
    expect(await listRunAnswers(db)).toEqual([{ runId: 'r1', correct: true }]);
    await expect(db.runAsync("UPDATE review_events SET run_id = 'r2' WHERE id = 'e1'", [])).rejects.toThrow(
      /append-only/,
    );
  });

  it('lists finished runs and leaves ordinary sessions out', async () => {
    const db = await database();
    await saveStudySession(db, run);
    await saveStudySession(db, { ...session, id: 's2' });

    expect(await listFinishedRuns(db)).toEqual([
      { id: 'r1', clock: 'refill', format: 'format-a', targetLanguage: 'de', learnerLanguage: 'fr' },
    ]);
    expect((await listUnuploadedStudySessions(db, 10)).find((each) => each.id === 'r1')).toEqual(run);
  });

  it('never changes what a finished run was', async () => {
    const db = await database();
    await saveStudySession(db, run);
    await expect(db.runAsync("UPDATE study_sessions SET timed_seed = 'other'", [])).rejects.toThrow(/append-only/);
  });
});

describe('timed runs from the server', () => {
  it('reads a run, and an ordinary session with or without the empty columns', () => {
    const timed = { ...serverSession, timed_clock: 'refill', timed_format: 'format-a', timed_seed: 's1' };
    expect(parseServerStudySession(timed)).toEqual(run);
    expect(parseServerStudySession(serverSession)).toEqual(session);
    const empty = { ...serverSession, timed_clock: null, timed_format: null, timed_seed: null };
    expect(parseServerStudySession(empty)).toEqual(session);
  });

  it.each([
    { timed_clock: 'refill' },
    { timed_clock: 'sundial', timed_format: 'format-a', timed_seed: 's1' },
    { timed_clock: 'refill', timed_format: 'format-a', timed_seed: '' },
  ])('refuses a broken run (%o)', (columns) => {
    expect(() => parseServerStudySession({ ...serverSession, ...columns })).toThrow(/timed run/);
  });

  it('reads the run of an answer', () => {
    const row = {
      id: 'e1',
      word_id: 'w1',
      exercise_type: 'format-a',
      rating: null,
      correct: true,
      hints_used: 0,
      response_time_ms: 900,
      answered_at: '2026-03-01T10:00:00+00:00',
      local_date: '2026-03-01',
      device_id: 'd1',
      target_language: 'de',
      learner_language: 'fr',
      pack_version: 1,
    };
    expect(parseServerEvent({ ...row, run_id: 'r1' })).toEqual({ ...answer, runId: 'r1' });
    expect(parseServerEvent({ ...row, run_id: null })).toEqual(answer);
  });
});
