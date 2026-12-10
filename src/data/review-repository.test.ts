import { answer, createScheduler, unratedAnswer } from '@/core/learning';
import type { Scheduler } from '@/core/learning';

import { getDeviceId } from './device';
import { migrate } from './migrate';
import { newId } from './new-id';
import {
  listCards,
  listReviewEvents,
  loadFirstAnswerDate,
  listUnuploadedEvents,
  listWordEvents,
  loadCard,
  loadWordPackInfo,
  loadWordProgress,
  markEventsUploaded,
  saveAnswer,
  saveUnratedAnswer,
} from './review-repository';
import { loadSessionCandidates } from './session-candidates';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';

let scheduler: Scheduler;
const now = new Date('2026-02-01T09:00:00.000Z');

beforeAll(async () => {
  scheduler = await createScheduler();
});

async function seeded(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await db.runAsync(
    `INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
     VALUES ('en:es', 'en', 'es', 3, 'Starter', '[]', '2026-01-01T00:00:00.000Z')`,
    [],
  );
  await db.runAsync(
    `INSERT INTO chapters (id, pack_id, title, position) VALUES ('en:es/c1', 'en:es', 'Chapter 1', 0)`,
    [],
  );
  for (const [position, [id, deleted]] of (
    [
      ['cat', null],
      ['dog', null],
      ['old', '2026-01-02T00:00:00.000Z'],
    ] as const
  ).entries()) {
    await db.runAsync(
      `INSERT INTO words (id, pack_id, term, translations, deleted_at, chapter_id, position)
       VALUES (?, 'en:es', ?, '["x"]', ?, 'en:es/c1', ?)`,
      [id, id, deleted, position],
    );
  }
  return db;
}

async function answered(db: SqlDatabase, wordId: string, correct: boolean, at: Date) {
  const pack = await loadWordPackInfo(db, wordId);
  return answer(
    scheduler,
    await loadCard(db, wordId),
    { wordId, exerciseType: 'word-match', recallKind: 'recognition', correct, hintsUsed: 0, responseTimeMs: 900 },
    { eventId: await newId(db, at), at, localDate: '2026-02-01', deviceId: await getDeviceId(db, at), ...pack },
  );
}

describe('review repository', () => {
  it('saves the event and its card together, and reads both back unchanged', async () => {
    const db = await seeded();
    const { event, card } = await answered(db, 'cat', true, now);
    await saveAnswer(db, event, card);
    expect(await listReviewEvents(db)).toEqual([event]);
    expect(await loadCard(db, 'cat')).toEqual(card);
    expect(event.packVersion).toBe(3);
  });

  it('knows the date of the first answer, and none before there is one', async () => {
    const db = await seeded();
    expect(await loadFirstAnswerDate(db)).toBeNull();
    const { event, card } = await answered(db, 'cat', true, now);
    await saveAnswer(db, event, card);
    expect(await loadFirstAnswerDate(db)).toBe('2026-02-01');
  });

  it('saves neither when the event cannot be stored (same id twice)', async () => {
    const db = await seeded();
    const first = await answered(db, 'cat', true, now);
    await saveAnswer(db, first.event, first.card);
    const second = await answered(db, 'cat', false, new Date('2026-02-02T09:00:00.000Z'));
    await expect(saveAnswer(db, { ...second.event, id: first.event.id }, second.card)).rejects.toThrow();
    expect(await loadCard(db, 'cat')).toEqual(first.card);
    expect(await listReviewEvents(db)).toHaveLength(1);
  });

  describe('with parts the test opened', () => {
    /** One group of three parts; the test opened the first two (`cat`, then `dog`), and `sun` waits in the third. */
    async function placed(): Promise<SqlDatabase> {
      const db = await seeded();
      await db.execAsync(`
        INSERT INTO word_groups (id, pack_id, title, position, suggested) VALUES ('en:es/g', 'en:es', 'G', 0, 1);
        INSERT INTO word_parts (id, group_id, pack_id, position)
          VALUES ('en:es/g.1', 'en:es/g', 'en:es', 0), ('en:es/g.2', 'en:es/g', 'en:es', 1), ('en:es/g.3', 'en:es/g', 'en:es', 2);
        UPDATE words SET part_id = 'en:es/g.1' WHERE id = 'cat';
        UPDATE words SET part_id = 'en:es/g.2', position = 10 WHERE id = 'dog';
        INSERT INTO words (id, pack_id, term, translations, chapter_id, position, part_id)
          VALUES ('sun', 'en:es', 'sun', '["x"]', 'en:es/c1', 20, 'en:es/g.3');
        INSERT INTO part_unlocks (id, pack_id, pack_version, part_id, source, unlocked_at, local_date, device_id)
          VALUES ('u1', 'en:es', 3, 'en:es/g.1', 'placement', '2026-01-10T10:00:00.000Z', '2026-01-10', 'd'),
                 ('u2', 'en:es', 3, 'en:es/g.2', 'placement', '2026-01-10T10:00:00.000Z', '2026-01-10', 'd');
      `);
      return db;
    }

    it('checks their words, the last part first, and teaches the first step after them', async () => {
      const candidates = await loadSessionCandidates(await placed(), now, 10);
      expect(candidates.checkWordIds).toEqual(['dog', 'cat']);
      expect(candidates.newWords.map((word) => word.wordId)).toEqual(['sun']);
    });

    it('teaches what is left of a part once its checks fail', async () => {
      const db = await placed();
      await db.execAsync(`INSERT INTO words (id, pack_id, term, translations, chapter_id, position, part_id)
        VALUES ('left', 'en:es', 'left', '["x"]', 'en:es/c1', 11, 'en:es/g.2')`);
      // Eight checks of the second part, four right: below 60%.
      for (let i = 0; i < 8; i += 1) {
        await db.execAsync(`
          INSERT INTO words (id, pack_id, term, translations, chapter_id, position, part_id, deleted_at)
            VALUES ('k${i}', 'en:es', 'k${i}', '["x"]', 'en:es/c1', ${12 + i}, 'en:es/g.2', '2026-01-12T00:00:00.000Z');
          INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms, answered_at,
              local_date, device_id, target_language, learner_language, pack_version)
            VALUES ('q${i}', 'k${i}', 'quick-check', '${i < 4 ? 'good' : 'again'}', ${i < 4 ? 1 : 0}, 0, 1,
              '2026-01-12T00:00:0${i}.000Z', '2026-01-12', 'd', 'en', 'es', 3);
        `);
      }
      const candidates = await loadSessionCandidates(db, now, 10);
      expect(candidates.checkWordIds).toEqual(['cat']);
      expect(candidates.newWords.map((word) => word.wordId)).toEqual(['dog', 'left']);
    });
  });

  it('saves a placement answer with no rating and no card, and the word stays new', async () => {
    const db = await seeded();
    const pack = await loadWordPackInfo(db, 'cat');
    const event = unratedAnswer(
      { wordId: 'cat', exerciseType: 'placement-test', recallKind: 'recognition', correct: true, hintsUsed: 0, responseTimeMs: 800 },
      { eventId: await newId(db, now), at: now, localDate: '2026-02-01', deviceId: await getDeviceId(db, now), ...pack },
    );
    await saveUnratedAnswer(db, event);
    expect(await listReviewEvents(db)).toEqual([event]);
    expect(await loadCard(db, 'cat')).toBeNull();
    expect((await loadSessionCandidates(db, now, 10)).newWords.map((word) => word.wordId)).toContain('cat');
  });

  it('refuses to save a rated answer without its card', async () => {
    const db = await seeded();
    const { event } = await answered(db, 'cat', true, now);
    await expect(saveUnratedAnswer(db, event)).rejects.toThrow('no rating');
    expect(await listReviewEvents(db)).toEqual([]);
  });

  it('does not count a placement answer as the latest answer of a word', async () => {
    const db = await seeded();
    const first = await answered(db, 'cat', true, now);
    await saveAnswer(db, first.event, first.card);
    const later = new Date('2026-02-02T09:00:00.000Z');
    await saveUnratedAnswer(
      db,
      unratedAnswer(
        { wordId: 'cat', exerciseType: 'placement-test', recallKind: 'recognition', correct: false, hintsUsed: 0, responseTimeMs: 800 },
        { eventId: await newId(db, later), at: later, localDate: '2026-02-02', deviceId: 'd', ...(await loadWordPackInfo(db, 'cat')) },
      ),
    );
    expect((await loadWordProgress(db, ['cat'], [])).get('cat')?.lastAnswer?.exerciseType).toBe('word-match');
  });

  it('refuses an event and a card for different words', async () => {
    const db = await seeded();
    const { event, card } = await answered(db, 'cat', true, now);
    await expect(saveAnswer(db, event, { ...card, wordId: 'dog' })).rejects.toThrow('same word');
  });

  it('lists due words (most overdue first) and new words, leaving out words dropped from the pack', async () => {
    const db = await seeded();
    const cat = await answered(db, 'cat', true, now);
    await saveAnswer(db, cat.event, cat.card);
    expect(await loadSessionCandidates(db, now, 10)).toEqual({ dueWordIds: [], nextDayWordIds: [], newWords: [{ wordId: 'dog', groupId: null }], checkWordIds: [] });
    const later = new Date(Date.parse(cat.card.dueAt) + 1000);
    expect(await loadSessionCandidates(db, later, 10)).toEqual({ dueWordIds: ['cat'], nextDayWordIds: [], newWords: [{ wordId: 'dog', groupId: null }], checkWordIds: [] });
  });

  it('tells how far each answered word is: whether it left the learning phase, and its latest answer', async () => {
    const db = await seeded();
    const cat = await answered(db, 'cat', true, now);
    await saveAnswer(db, cat.event, { ...cat.card, phase: 'review' });
    const dog = await answered(db, 'dog', true, now);
    await saveAnswer(db, dog.event, { ...dog.card, phase: 'relearning' });

    // An older answer saved later (restored from another phone) is not the latest one.
    const olderAt = new Date('2026-01-31T09:00:00.000Z');
    const older = { ...cat.event, id: await newId(db, olderAt), correct: false, answeredAt: olderAt.toISOString() };
    await saveAnswer(db, older, { ...cat.card, phase: 'review' });

    const lastAnswer = { exerciseType: 'word-match', correct: true, hintsUsed: 0 };
    expect(await loadWordProgress(db, ['cat', 'dog', 'old'], [])).toEqual(
      new Map([
        ['cat', { graduated: true, lastAnswer, lastHeard: null }],
        ['dog', { graduated: false, lastAnswer, lastHeard: null }],
      ]),
    );
    expect(await loadWordProgress(db, [], [])).toEqual(new Map());
  });

  it('tells which listening game a word was last heard in, whatever came after it', async () => {
    const db = await seeded();
    const listening = ['listen-choose', 'listen-type'];
    const heardFirst = await answered(db, 'cat', true, now);
    await saveAnswer(db, { ...heardFirst.event, exerciseType: 'listen-type' }, heardFirst.card);
    const heardAt = new Date('2026-02-02T09:00:00.000Z');
    const heard = await answered(db, 'cat', true, heardAt);
    await saveAnswer(db, { ...heard.event, exerciseType: 'listen-choose' }, heard.card);
    const written = await answered(db, 'cat', true, new Date('2026-02-03T09:00:00.000Z'));
    await saveAnswer(db, { ...written.event, exerciseType: 'type-word' }, written.card);

    const progress = (await loadWordProgress(db, ['cat'], listening)).get('cat');
    expect([progress?.lastAnswer?.exerciseType, progress?.lastHeard]).toEqual(['type-word', 'listen-choose']);
    expect((await loadWordProgress(db, ['cat'], [])).get('cat')?.lastHeard).toBeNull();
  });

  it('lists new words in the order the pack teaches them, whatever order they were installed in', async () => {
    const db = await seeded();
    await db.runAsync("UPDATE words SET position = 5 WHERE id = 'cat'", []);
    await db.runAsync("UPDATE words SET position = 1 WHERE id = 'dog'", []);
    expect((await loadSessionCandidates(db, now, 10)).newWords.map((word) => word.wordId)).toEqual(['dog', 'cat']);
  });

  it("lists one word's latest answers, newest first, up to the limit", async () => {
    const db = await seeded();
    const times = [now, new Date('2026-02-02T09:00:00.000Z'), new Date('2026-02-03T09:00:00.000Z')];
    const events = [];
    for (const at of times) {
      const next = await answered(db, 'cat', true, at);
      await saveAnswer(db, next.event, next.card);
      events.push(next.event);
    }
    const dog = await answered(db, 'dog', false, now);
    await saveAnswer(db, dog.event, dog.card);
    expect(await listWordEvents(db, 'cat', 10)).toEqual([events[2], events[1], events[0]]);
    expect(await listWordEvents(db, 'cat', 2)).toEqual([events[2], events[1]]);
    expect(await listWordEvents(db, 'bird', 10)).toEqual([]);
  });

  it('refuses a stored card whose scheduler memory is damaged', async () => {
    const db = await seeded();
    const { event, card } = await answered(db, 'cat', true, now);
    await saveAnswer(db, event, card);
    await db.runAsync(`UPDATE cards SET memory = '{"stability":"lots"}' WHERE word_id = 'cat'`, []);
    await expect(loadCard(db, 'cat')).rejects.toThrow('bad scheduler memory');
    await expect(listCards(db)).rejects.toThrow('bad scheduler memory');
  });
});

describe('device id and new ids', () => {
  it('makes the device id once and keeps it', async () => {
    const db = await seeded();
    const first = await getDeviceId(db, now);
    expect(await getDeviceId(db, new Date('2030-01-01T00:00:00.000Z'))).toBe(first);
  });

  it('makes distinct UUIDv7 ids that sort by time', async () => {
    const db = await seeded();
    const a = await newId(db, now);
    const b = await newId(db, now);
    const c = await newId(db, new Date(now.getTime() + 1));
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(c > a && c > b).toBe(true);
  });
});

describe('events waiting to be uploaded', () => {
  async function saved(db: SqlDatabase, wordId: string, at: Date) {
    const { event, card } = await answered(db, wordId, true, at);
    await saveAnswer(db, event, card);
    return event;
  }

  it('lists the events the server has not received, oldest first, up to the limit', async () => {
    const db = await seeded();
    const first = await saved(db, 'cat', now);
    const second = await saved(db, 'dog', new Date('2026-02-02T09:00:00.000Z'));
    expect(await listUnuploadedEvents(db, 10)).toEqual([first, second]);
    expect(await listUnuploadedEvents(db, 1)).toEqual([first]);
  });

  it('stops listing an event once it is marked, and marking twice does no harm', async () => {
    const db = await seeded();
    const first = await saved(db, 'cat', now);
    const second = await saved(db, 'dog', new Date('2026-02-02T09:00:00.000Z'));
    await markEventsUploaded(db, [first.id], '2026-02-03T00:00:00.000Z');
    await markEventsUploaded(db, [first.id], '2026-02-04T00:00:00.000Z');
    expect(await listUnuploadedEvents(db, 10)).toEqual([second]);
    expect(await db.getAllAsync('SELECT uploaded_at FROM event_uploads', [])).toEqual([
      { uploaded_at: '2026-02-03T00:00:00.000Z' },
    ]);
  });

  it('never touches the events themselves', async () => {
    const db = await seeded();
    const event = await saved(db, 'cat', now);
    await markEventsUploaded(db, [event.id], '2026-02-03T00:00:00.000Z');
    expect(await listReviewEvents(db)).toEqual([event]);
  });
});
