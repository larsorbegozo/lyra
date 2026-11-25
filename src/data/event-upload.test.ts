import { answer, createScheduler } from '@/core/learning';
import type { ReviewEvent, Scheduler } from '@/core/learning';

import { getDeviceId } from './device';
import { uploadPendingEvents } from './event-upload';
import { migrate } from './migrate';
import { newId } from './new-id';
import { listReviewEvents, loadCard, loadWordPackInfo, saveAnswer } from './review-repository';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';

let scheduler: Scheduler;
const clock = () => new Date('2026-02-10T12:00:00.000Z');

beforeAll(async () => {
  scheduler = await createScheduler();
});

async function seeded(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await db.runAsync(
    `INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
     VALUES ('p', 'en', 'es', 1, 'Starter', '[]', '2026-01-01T00:00:00.000Z')`,
    [],
  );
  await db.runAsync(`INSERT INTO words (id, pack_id, term, translations) VALUES ('cat', 'p', 'cat', '["gato"]')`, []);
  return db;
}

/** Answers the same word `count` times, one minute apart, saving each answer. */
async function answerTimes(db: SqlDatabase, count: number, start = Date.parse('2026-02-01T09:00:00.000Z')) {
  const events: ReviewEvent[] = [];
  for (let i = 0; i < count; i++) {
    const at = new Date(start + i * 60_000);
    const pack = await loadWordPackInfo(db, 'cat');
    const result = await answer(
      scheduler,
      await loadCard(db, 'cat'),
      { wordId: 'cat', exerciseType: 'word-match', recallKind: 'recognition', correct: true, hintsUsed: 0, responseTimeMs: 800 },
      { eventId: await newId(db, at), at, localDate: '2026-02-01', deviceId: await getDeviceId(db, at), ...pack },
    );
    await saveAnswer(db, result.event, result.card);
    events.push(result.event);
  }
  return events;
}

describe('uploadPendingEvents', () => {
  it('sends everything in order, in batches, and has nothing left afterwards', async () => {
    const db = await seeded();
    const events = await answerTimes(db, 5);
    const batches: string[][] = [];
    const sent = await uploadPendingEvents(db, async (batch) => void batches.push(batch.map((e) => e.id)), clock, 2);
    expect(sent).toBe(5);
    expect(batches).toEqual([
      [events[0].id, events[1].id],
      [events[2].id, events[3].id],
      [events[4].id],
    ]);
    expect(
      await uploadPendingEvents(
        db,
        async () => {
          throw new Error('nothing should be sent');
        },
        clock,
      ),
    ).toBe(0);
  });

  it('keeps what was sent before a failure, leaves the rest waiting, and carries on next time', async () => {
    const db = await seeded();
    const events = await answerTimes(db, 4);
    let calls = 0;
    await expect(
      uploadPendingEvents(
        db,
        async () => {
          if (++calls === 2) throw new Error('offline');
        },
        clock,
        2,
      ),
    ).rejects.toThrow('offline');

    const resent: string[] = [];
    await uploadPendingEvents(db, async (batch) => void resent.push(...batch.map((e) => e.id)), clock, 2);
    expect(resent).toEqual([events[2].id, events[3].id]);
  });

  it('picks up an answer saved after an earlier upload', async () => {
    const db = await seeded();
    await answerTimes(db, 2);
    await uploadPendingEvents(db, async () => undefined, clock);
    const [later] = await answerTimes(db, 1, Date.parse('2026-02-05T09:00:00.000Z'));
    const sent: string[] = [];
    await uploadPendingEvents(db, async (batch) => void sent.push(...batch.map((e) => e.id)), clock);
    expect(sent).toEqual([later.id]);
  });

  it('never changes the events it uploads', async () => {
    const db = await seeded();
    const events = await answerTimes(db, 3);
    await uploadPendingEvents(db, async () => undefined, clock);
    expect(await listReviewEvents(db)).toEqual(events);
  });
});
