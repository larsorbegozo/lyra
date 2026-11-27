import { replayEvents } from '@/core/learning';
import type { Rating, ReviewEvent, Scheduler } from '@/core/learning';

import { DOWNLOAD_PAGE_SIZE, readAfterCursor, saveCursor } from './download-cursor';
import type { DownloadCursor, FetchPage } from './download-cursor';
import { insertEvent, listEventsOfWord, markEventsUploaded, saveCard } from './review-repository';
import { serverRow } from './server-row';
import type { SqlDatabase } from './sql-database';
import { withWriteTransaction } from './write-transaction';

export interface RestoreResult {
  /** Events that were new to this phone. */
  added: number;
  /** Events left out: invalid, or for a word that is not installed here (yet). */
  skipped: number;
}

const RATINGS: readonly Rating[] = ['again', 'hard', 'good', 'easy'];

/**
 * Checks an event from the server before it is trusted (it crosses a boundary). Throws when anything is off, so one bad
 * row can be left out instead of failing the whole restore. Postgres writes a timestamp as `…+00:00`; it is stored the way
 * this phone writes its own, so a restored event sorts and replays exactly like the original.
 */
export function parseServerEvent(row: unknown): ReviewEvent {
  const { field, text, whole, timestamp, localDate } = serverRow(row, 'an event');
  // A null rating is an answer that schedules nothing (a placement answer); anything else must be a known rating.
  const rating = field('rating') === null ? null : RATINGS.find((candidate) => candidate === field('rating'));
  if (rating === undefined) throw new Error('Event field "rating" is not a known rating.');
  if (typeof field('correct') !== 'boolean') throw new Error('Event field "correct" is not true or false.');
  return {
    id: text('id'),
    wordId: text('word_id'),
    exerciseType: text('exercise_type'),
    rating,
    correct: field('correct') === true,
    hintsUsed: whole('hints_used', 0),
    responseTimeMs: whole('response_time_ms', 0),
    answeredAt: timestamp('answered_at'),
    localDate: localDate('local_date'),
    deviceId: text('device_id'),
    targetLanguage: text('target_language'),
    learnerLanguage: text('learner_language'),
    packVersion: whole('pack_version', 1),
  };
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
    await saveCursor(db, userId, 'review_events', cursor);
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
  fetchPage: FetchPage,
  now: () => Date,
  pageSize: number = DOWNLOAD_PAGE_SIZE,
): Promise<RestoreResult> {
  let added = 0;
  let skipped = 0;
  await readAfterCursor(db, userId, 'review_events', fetchPage, pageSize, async (rows, cursor) => {
    const events: ReviewEvent[] = [];
    for (const row of rows) {
      try {
        events.push(parseServerEvent(row));
      } catch (error) {
        console.warn('An event from the server was left out.', error);
        skipped += 1;
      }
    }
    const stored = await storePage(db, scheduler, userId, events, cursor, now);
    added += stored.added;
    skipped += stored.skipped;
  });
  return { added, skipped };
}
