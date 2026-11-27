import { answer, createScheduler, replayEvents } from '@/core/learning';
import type { ReviewEvent, Scheduler } from '@/core/learning';

import { restoreEvents, parseServerEvent } from './event-download';
import type { DownloadCursor, FetchEventPage } from './event-download';
import { getDeviceId } from './device';
import { migrate } from './migrate';
import { newId } from './new-id';
import { listCards, listReviewEvents, listUnuploadedEvents, loadCard, loadWordPackInfo, saveAnswer } from './review-repository';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';

let scheduler: Scheduler;
const clock = () => new Date('2026-03-01T00:00:00.000Z');
const USER = 'user-1';

beforeAll(async () => {
  scheduler = await createScheduler();
});

async function emptyPhone(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await db.runAsync(
    `INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
     VALUES ('p', 'en', 'es', 1, 'Starter', '[]', '2026-01-01T00:00:00.000Z')`,
    [],
  );
  for (const word of ['cat', 'dog']) {
    await db.runAsync(`INSERT INTO words (id, pack_id, term, translations) VALUES (?, 'p', ?, '["x"]')`, [word, word]);
  }
  return db;
}

function serverRow(event: ReviewEvent, receivedAt: string) {
  return {
    id: event.id,
    word_id: event.wordId,
    exercise_type: event.exerciseType,
    rating: event.rating,
    correct: event.correct,
    hints_used: event.hintsUsed,
    response_time_ms: event.responseTimeMs,
    // Postgres writes timestamps like this.
    answered_at: event.answeredAt.replace('Z', '+00:00'),
    local_date: event.localDate,
    device_id: event.deviceId,
    target_language: event.targetLanguage,
    learner_language: event.learnerLanguage,
    pack_version: event.packVersion,
    received_at: receivedAt,
  };
}

/** A server that holds rows and answers the way `fetchEventsFromSupabase` asks: after a cursor, in order, up to a limit. */
type ServerRow = { id: string; received_at: string } & Record<string, unknown>;

function fakeServer(rows: ServerRow[]) {
  const asked: (DownloadCursor | null)[] = [];
  const fetchPage: FetchEventPage = async (after, limit) => {
    asked.push(after);
    return [...rows]
      .sort((a, b) => (a.received_at === b.received_at ? a.id.localeCompare(b.id) : a.received_at.localeCompare(b.received_at)))
      .filter((row) => !after || row.received_at > after.receivedAt || (row.received_at === after.receivedAt && row.id > after.eventId))
      .slice(0, limit);
  };
  return { fetchPage, asked, rows };
}

/** Events another phone made for `wordId`, one a day. They are never saved on the phone under test. */
async function otherPhoneAnswers(wordId: string, days: number[], correct = true): Promise<ReviewEvent[]> {
  const other = await emptyPhone();
  const events: ReviewEvent[] = [];
  for (const day of days) {
    const at = new Date(Date.UTC(2026, 1, day, 9));
    const pack = await loadWordPackInfo(other, wordId);
    const result = await answer(
      scheduler,
      await loadCard(other, wordId),
      { wordId, exerciseType: 'word-match', recallKind: 'recognition', correct, hintsUsed: 0, responseTimeMs: 700 },
      { eventId: await newId(other, at), at, localDate: `2026-02-${String(day).padStart(2, '0')}`, deviceId: 'other-phone', ...pack },
    );
    await saveAnswer(other, result.event, result.card);
    events.push(result.event);
  }
  return events;
}

describe('restoreEvents', () => {
  it('rebuilds a fresh phone: the events, the cards by replay, and nothing left to upload', async () => {
    const events = [...(await otherPhoneAnswers('cat', [1, 3, 8])), ...(await otherPhoneAnswers('dog', [2], false))];
    const server = fakeServer(events.map((event, i) => serverRow(event, `2026-02-20T10:00:0${i}.000000+00:00`)));
    const db = await emptyPhone();

    expect(await restoreEvents(db, scheduler, USER, server.fetchPage, clock)).toEqual({ added: 4, skipped: 0 });

    expect(await listReviewEvents(db)).toEqual([...events].sort((a, b) => a.answeredAt.localeCompare(b.answeredAt)));
    expect(await listCards(db)).toEqual(replayEvents(scheduler, events));
    expect(await listUnuploadedEvents(db, 10)).toEqual([]);
  });

  it('stores a placement answer as history without giving its word a card', async () => {
    const [studied] = await otherPhoneAnswers('cat', [1]);
    const probe: ReviewEvent = { ...studied, id: '01890a5d-0000-7000-8000-000000000001', wordId: 'dog', exerciseType: 'placement-test', rating: null };
    const server = fakeServer([serverRow(probe, '2026-02-20T10:00:00.000000+00:00'), serverRow(studied, '2026-02-20T10:00:01.000000+00:00')]);
    const db = await emptyPhone();

    expect(await restoreEvents(db, scheduler, USER, server.fetchPage, clock)).toEqual({ added: 2, skipped: 0 });

    expect((await listReviewEvents(db)).map((event) => [event.wordId, event.rating]).sort()).toEqual([
      ['cat', 'good'],
      ['dog', null],
    ]);
    expect([...(await listCards(db)).keys()]).toEqual(['cat']);
  });

  it('reads only what is new next time, and does nothing when there is nothing new', async () => {
    const [first, second] = await otherPhoneAnswers('cat', [1, 2]);
    const server = fakeServer([serverRow(first, '2026-02-20T10:00:00.000000+00:00')]);
    const db = await emptyPhone();
    await restoreEvents(db, scheduler, USER, server.fetchPage, clock);

    server.rows.push(serverRow(second, '2026-02-21T10:00:00.000000+00:00'));
    expect(await restoreEvents(db, scheduler, USER, server.fetchPage, clock)).toEqual({ added: 1, skipped: 0 });
    // It asked only for what comes after the first event, not for everything again.
    expect(server.asked.at(-1)).toEqual({ receivedAt: '2026-02-20T10:00:00.000000+00:00', eventId: first.id });
    expect(await restoreEvents(db, scheduler, USER, server.fetchPage, clock)).toEqual({ added: 0, skipped: 0 });
    expect(server.asked.at(-1)).toEqual({ receivedAt: '2026-02-21T10:00:00.000000+00:00', eventId: second.id });
    expect(await listCards(db)).toEqual(replayEvents(scheduler, [first, second]));
  });

  it('picks up an event another phone uploaded late, even though it was answered before ones already read', async () => {
    const [early, late] = await otherPhoneAnswers('cat', [1, 5]);
    const server = fakeServer([serverRow(late, '2026-02-20T10:00:00.000000+00:00')]);
    const db = await emptyPhone();
    await restoreEvents(db, scheduler, USER, server.fetchPage, clock);

    server.rows.push(serverRow(early, '2026-02-25T10:00:00.000000+00:00'));
    await restoreEvents(db, scheduler, USER, server.fetchPage, clock);
    expect(await listCards(db)).toEqual(replayEvents(scheduler, [early, late]));
  });

  it('merges with answers the phone made on its own before signing in, and marks only the server\'s as uploaded', async () => {
    const db = await emptyPhone();
    const pack = await loadWordPackInfo(db, 'cat');
    const at = new Date('2026-02-10T09:00:00.000Z');
    const own = await answer(
      scheduler,
      null,
      { wordId: 'cat', exerciseType: 'word-match', recallKind: 'recognition', correct: true, hintsUsed: 0, responseTimeMs: 600 },
      { eventId: await newId(db, at), at, localDate: '2026-02-10', deviceId: await getDeviceId(db, at), ...pack },
    );
    await saveAnswer(db, own.event, own.card);

    const [theirs] = await otherPhoneAnswers('cat', [4]);
    const server = fakeServer([serverRow(theirs, '2026-02-20T10:00:00.000000+00:00')]);
    await restoreEvents(db, scheduler, USER, server.fetchPage, clock);

    expect(await listCards(db)).toEqual(replayEvents(scheduler, [own.event, theirs]));
    expect(await listUnuploadedEvents(db, 10)).toEqual([own.event]);
  });

  it('marks an event the phone already has as uploaded, without adding it again', async () => {
    const db = await emptyPhone();
    const [event] = await otherPhoneAnswers('cat', [1]);
    await db.runAsync(
      `INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms, answered_at,
         local_date, device_id, target_language, learner_language, pack_version) VALUES (?, ?, ?, ?, 1, 0, 700, ?, ?, ?, 'en', 'es', 1)`,
      [event.id, event.wordId, event.exerciseType, event.rating, event.answeredAt, event.localDate, event.deviceId],
    );
    expect(await listUnuploadedEvents(db, 10)).toHaveLength(1);
    const server = fakeServer([serverRow(event, '2026-02-20T10:00:00.000000+00:00')]);
    expect(await restoreEvents(db, scheduler, USER, server.fetchPage, clock)).toEqual({ added: 0, skipped: 0 });
    expect(await listUnuploadedEvents(db, 10)).toEqual([]);
  });

  it('works through several pages', async () => {
    const events = await otherPhoneAnswers('cat', [1, 2, 3, 4, 5]);
    const server = fakeServer(events.map((event, i) => serverRow(event, `2026-02-20T10:00:0${i}.000000+00:00`)));
    const db = await emptyPhone();
    expect(await restoreEvents(db, scheduler, USER, server.fetchPage, clock, 2)).toEqual({ added: 5, skipped: 0 });
    expect(server.asked).toHaveLength(3);
    expect(await listCards(db)).toEqual(replayEvents(scheduler, events));
  });

  it('keeps events with the same server timestamp apart by their id, across a page boundary', async () => {
    const events = await otherPhoneAnswers('cat', [1, 2, 3]);
    const server = fakeServer(events.map((event) => serverRow(event, '2026-02-20T10:00:00.000000+00:00')));
    const db = await emptyPhone();
    expect((await restoreEvents(db, scheduler, USER, server.fetchPage, clock, 2)).added).toBe(3);
  });

  it('leaves out events for words that are not installed and events that are not valid, and still moves on', async () => {
    const [good] = await otherPhoneAnswers('cat', [1]);
    const [dogEvent] = await otherPhoneAnswers('dog', [2]);
    const unknown = { ...dogEvent, wordId: 'not-installed' };
    const broken = { ...serverRow(dogEvent, '2026-02-20T10:00:03.000000+00:00'), rating: 'perfect', id: 'broken' };
    const server = fakeServer([
      serverRow(good, '2026-02-20T10:00:01.000000+00:00'),
      serverRow(unknown, '2026-02-20T10:00:02.000000+00:00'),
      broken,
    ]);
    const db = await emptyPhone();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(await restoreEvents(db, scheduler, USER, server.fetchPage, clock)).toEqual({ added: 1, skipped: 2 });
    warn.mockRestore();
    expect(await listReviewEvents(db)).toEqual([good]);
    expect(server.asked).toHaveLength(1);
  });

  it('keeps a cursor for each account', async () => {
    const [event] = await otherPhoneAnswers('cat', [1]);
    const server = fakeServer([serverRow(event, '2026-02-20T10:00:00.000000+00:00')]);
    const db = await emptyPhone();
    await restoreEvents(db, scheduler, 'user-1', server.fetchPage, clock);
    await restoreEvents(db, scheduler, 'user-2', server.fetchPage, clock);
    // Each account starts from the beginning, and neither is held back by the other's cursor.
    expect(server.asked).toEqual([null, null]);
    await restoreEvents(db, scheduler, 'user-1', server.fetchPage, clock);
    expect(server.asked.at(-1)).toEqual({ receivedAt: '2026-02-20T10:00:00.000000+00:00', eventId: event.id });
  });

  it('saves nothing of a page when its cards cannot be rebuilt', async () => {
    const [event] = await otherPhoneAnswers('cat', [1]);
    const server = fakeServer([serverRow(event, '2026-02-20T10:00:00.000000+00:00')]);
    const db = await emptyPhone();
    await db.execAsync('DROP TABLE cards');
    await expect(restoreEvents(db, scheduler, USER, server.fetchPage, clock)).rejects.toThrow();
    expect(await listReviewEvents(db)).toEqual([]);
  });
});

describe('parseServerEvent', () => {
  const [base] = [serverRow({
    id: '01890a5d-ac96-774b-bcce-b302099a8057',
    wordId: 'cat',
    exerciseType: 'word-match',
    rating: 'good',
    correct: true,
    hintsUsed: 0,
    responseTimeMs: 900,
    answeredAt: '2026-02-01T09:00:00.123Z',
    localDate: '2026-02-01',
    deviceId: 'd',
    targetLanguage: 'en',
    learnerLanguage: 'es',
    packVersion: 2,
  }, '2026-02-02T00:00:00.000000+00:00')];

  it('accepts no rating (a placement answer), but not a missing one', () => {
    expect(parseServerEvent({ ...base, rating: null }).rating).toBeNull();
    const { rating: _dropped, ...withoutRating } = base;
    expect(() => parseServerEvent(withoutRating)).toThrow();
  });

  it('stores the time the way the phone writes its own', () => {
    expect(parseServerEvent(base).answeredAt).toBe('2026-02-01T09:00:00.123Z');
  });

  it.each([
    ['a rating that is not known', { rating: 'perfect' }],
    ['correct that is not true or false', { correct: 1 }],
    ['a date that is not a date', { answered_at: 'yesterday' }],
    ['a local date in the wrong shape', { local_date: '1/2/2026' }],
    ['negative hints', { hints_used: -1 }],
    ['a pack version of zero', { pack_version: 0 }],
    ['an empty word id', { word_id: '' }],
  ])('refuses %s', (_name, change) => {
    expect(() => parseServerEvent({ ...base, ...change })).toThrow();
  });

  it('refuses something that is not an object', () => {
    expect(() => parseServerEvent(null)).toThrow();
    expect(() => parseServerEvent('event')).toThrow();
  });
});
