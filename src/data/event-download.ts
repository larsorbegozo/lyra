import { replayEvents } from '@/core/learning';
import type { Rating, ReviewEvent, Scheduler } from '@/core/learning';

import { insertEvent, listEventsOfWord, markEventsUploaded, saveCard } from './review-repository';
import type { SqlDatabase } from './sql-database';
import { withWriteTransaction } from './write-transaction';

/** Events per request while restoring. */
export const DOWNLOAD_PAGE_SIZE = 500;

/** The last event read: the server's own timestamp for it, kept exactly as sent, and its id to break ties. */
export interface DownloadCursor {
  receivedAt: string;
  eventId: string;
}

/** Asks the server for the next events of the signed-in account, in the order (`received_at`, `id`), after the cursor. */
export type FetchEventPage = (after: DownloadCursor | null, limit: number) => Promise<unknown[]>;

export interface RestoreResult {
  /** Events that were new to this phone. */
  added: number;
  /** Events left out: invalid, or for a word that is not installed here (yet). */
  skipped: number;
}

const RATINGS: readonly Rating[] = ['again', 'hard', 'good', 'easy'];
const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;

function fieldOf(row: unknown): (key: string) => unknown {
  if (typeof row !== 'object' || row === null) throw new Error('The server sent an event that is not an object.');
  return (key) => (row as Record<string, unknown>)[key];
}

function text(value: unknown, key: string): string {
  if (typeof value !== 'string' || value === '') throw new Error(`Event field "${key}" is not text.`);
  return value;
}

function whole(value: unknown, key: string, min: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
    throw new Error(`Event field "${key}" is not a whole number of at least ${min}.`);
  }
  return value;
}

/** Where an event sits in the server's order. Without it the restore cannot go on, so failing here is on purpose. */
function positionOf(row: unknown): DownloadCursor {
  const field = fieldOf(row);
  return { receivedAt: text(field('received_at'), 'received_at'), eventId: text(field('id'), 'id') };
}

/**
 * Checks an event from the server before it is trusted (it crosses a boundary). Throws when anything is off, so one bad
 * row can be left out instead of failing the whole restore. Postgres writes a timestamp as `…+00:00`; it is stored the way
 * this phone writes its own (`toISOString`), so a restored event sorts and replays exactly like the original.
 */
export function parseServerEvent(row: unknown): ReviewEvent {
  const field = fieldOf(row);
  // A null rating is an answer that schedules nothing (a placement answer); anything else must be a known rating.
  const rating = field('rating') === null ? null : RATINGS.find((candidate) => candidate === field('rating'));
  if (rating === undefined) throw new Error('Event field "rating" is not a known rating.');
  if (typeof field('correct') !== 'boolean') throw new Error('Event field "correct" is not true or false.');
  const answeredAt = new Date(text(field('answered_at'), 'answered_at'));
  if (Number.isNaN(answeredAt.getTime())) throw new Error('Event field "answered_at" is not a date.');
  const localDate = text(field('local_date'), 'local_date');
  if (!LOCAL_DATE.test(localDate)) throw new Error('Event field "local_date" is not YYYY-MM-DD.');
  return {
    id: text(field('id'), 'id'),
    wordId: text(field('word_id'), 'word_id'),
    exerciseType: text(field('exercise_type'), 'exercise_type'),
    rating,
    correct: field('correct') === true,
    hintsUsed: whole(field('hints_used'), 'hints_used', 0),
    responseTimeMs: whole(field('response_time_ms'), 'response_time_ms', 0),
    answeredAt: answeredAt.toISOString(),
    localDate,
    deviceId: text(field('device_id'), 'device_id'),
    targetLanguage: text(field('target_language'), 'target_language'),
    learnerLanguage: text(field('learner_language'), 'learner_language'),
    packVersion: whole(field('pack_version'), 'pack_version', 1),
  };
}

async function loadCursor(db: SqlDatabase, userId: string): Promise<DownloadCursor | null> {
  const row = await db.getFirstAsync<{ received_at: string; event_id: string }>(
    'SELECT received_at, event_id FROM download_cursors WHERE user_id = ?',
    [userId],
  );
  return row ? { receivedAt: row.received_at, eventId: row.event_id } : null;
}

async function saveCursor(db: SqlDatabase, userId: string, cursor: DownloadCursor): Promise<void> {
  await db.runAsync(
    `INSERT INTO download_cursors (user_id, received_at, event_id) VALUES (?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET received_at = excluded.received_at, event_id = excluded.event_id`,
    [userId, cursor.receivedAt, cursor.eventId],
  );
}

/** Which of these ids are already rows of `table`. `table` and `column` are fixed names from this file, never input. */
async function presentIds(db: SqlDatabase, table: 'review_events' | 'words', ids: readonly string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const rows = await db.getAllAsync<{ id: string }>(
    `SELECT id FROM ${table} WHERE id IN (${ids.map(() => '?').join(', ')})`,
    [...ids],
  );
  return new Set(rows.map((row) => row.id));
}

/**
 * Stores one page of events and brings the cards they touch up to date, all in one transaction together with moving the
 * cursor: either the page is fully in (events, cards, cursor) or not at all, so a crash can never leave events whose
 * cards were not rebuilt.
 */
async function storePage(
  db: SqlDatabase,
  scheduler: Scheduler,
  userId: string,
  events: readonly ReviewEvent[],
  cursor: DownloadCursor,
  now: () => Date,
): Promise<RestoreResult> {
  const result: RestoreResult = { added: 0, skipped: 0 };
  await withWriteTransaction(db, async () => {
    const have = await presentIds(db, 'review_events', events.map((event) => event.id));
    const knownWords = await presentIds(db, 'words', [...new Set(events.map((event) => event.wordId))]);
    const fresh = events.filter((event) => !have.has(event.id) && knownWords.has(event.wordId));
    for (const event of fresh) await insertEvent(db, event);
    result.added = fresh.length;
    result.skipped = events.filter((event) => !have.has(event.id) && !knownWords.has(event.wordId)).length;

    // The server has every one of these, so none of them is uploaded again.
    const onThisPhone = new Set([...have, ...fresh.map((event) => event.id)]);
    await markEventsUploaded(db, [...onThisPhone], now().toISOString());

    for (const wordId of new Set(fresh.map((event) => event.wordId))) {
      // Replaying all of a word's answers, not just the new ones: the phone may hold answers of its own from before.
      const card = replayEvents(scheduler, await listEventsOfWord(db, wordId)).get(wordId);
      if (card) await saveCard(db, card);
    }
    await saveCursor(db, userId, cursor);
  });
  return result;
}

/**
 * Brings this phone up to date with the account's events on the server: downloads the ones it has not read yet, stores
 * the ones it does not have, and rebuilds the cards they change by replaying each word's answers. Events for a word that
 * is not installed on this phone are left out (a pack that is downloaded later is read again from the start, see
 * docs/ARCHITECTURE.md). Safe to repeat: events already stored are only marked as uploaded.
 */
export async function restoreEvents(
  db: SqlDatabase,
  scheduler: Scheduler,
  userId: string,
  fetchPage: FetchEventPage,
  now: () => Date,
  pageSize: number = DOWNLOAD_PAGE_SIZE,
): Promise<RestoreResult> {
  let cursor = await loadCursor(db, userId);
  let added = 0;
  let skipped = 0;
  for (;;) {
    const rows = await fetchPage(cursor, pageSize);
    if (rows.length === 0) return { added, skipped };
    const last = positionOf(rows[rows.length - 1]);
    const events: ReviewEvent[] = [];
    for (const row of rows) {
      try {
        events.push(parseServerEvent(row));
      } catch (error) {
        console.warn('An event from the server was left out.', error);
        skipped += 1;
      }
    }
    const stored = await storePage(db, scheduler, userId, events, last, now);
    added += stored.added;
    skipped += stored.skipped;
    cursor = last;
    if (rows.length < pageSize) return { added, skipped };
  }
}
