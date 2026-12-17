import { replayEvents } from '@/core/learning';
import type { CardState, ReviewEvent, Scheduler } from '@/core/learning';

import { DOWNLOAD_PAGE_SIZE, readAfterCursor } from './download-cursor';
import type { FetchPage } from './download-cursor';
import { parseServerEvent } from './event-download';
import { UPLOAD_BATCH_SIZE, uploadInBatches } from './event-upload';
import type { SendEvents } from './event-upload';
import type { SqlDatabase } from './sql-database';
import { withWriteTransaction } from './write-transaction';

// The answers to the cards of the learner's own decks (`deck_review_events`; docs/ARCHITECTURE.md, Mis mazos). Append-only,
// like `review_events`, and read as the same `ReviewEvent`: the card is the event's word, so the scheduler, the replay and
// the quests take them unchanged. A deck has no pack, so its events carry one fixed pack version. There is no cached card
// table: a card's state is replayed from its events.

const DECK_PACK_VERSION = 1;

interface Row {
  id: string;
  card_id: string;
  exercise_type: string;
  rating: string | null;
  correct: number;
  hints_used: number;
  response_time_ms: number;
  answered_at: string;
  local_date: string;
  device_id: string;
  target_language: string;
  learner_language: string;
}

const COLUMNS = `id, card_id, exercise_type, rating, correct, hints_used, response_time_ms, answered_at, local_date,
  device_id, target_language, learner_language`;

/** A stored or downloaded row is checked by the same parser as any event that crosses a boundary. */
function eventOf(row: unknown, correct: unknown, cardId: unknown): ReviewEvent {
  return parseServerEvent({ ...(row as object), correct, word_id: cardId, pack_version: DECK_PACK_VERSION });
}

const fromRow = (row: Row): ReviewEvent => eventOf(row, row.correct === 1, row.card_id);

export function parseServerDeckEvent(row: unknown): ReviewEvent {
  if (typeof row !== 'object' || row === null || !('card_id' in row) || !('correct' in row)) {
    throw new Error('A deck event from the server is not a row.');
  }
  return eventOf(row, row.correct, row.card_id);
}

async function select(db: SqlDatabase, rest: string, params: (string | number)[]): Promise<ReviewEvent[]> {
  const rows = await db.getAllAsync<Row>(`SELECT ${COLUMNS} FROM deck_review_events ${rest}`, params);
  return rows.map(fromRow);
}

/** Appends one answer. An id already stored is left as it is. */
async function insert(db: SqlDatabase, event: ReviewEvent): Promise<void> {
  await db.runAsync(
    `INSERT INTO deck_review_events (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`,
    [
      event.id,
      event.wordId,
      event.exerciseType,
      event.rating,
      event.correct ? 1 : 0,
      event.hintsUsed,
      event.responseTimeMs,
      event.answeredAt,
      event.localDate,
      event.deviceId,
      event.targetLanguage,
      event.learnerLanguage,
    ],
  );
}

export function saveDeckAnswer(db: SqlDatabase, event: ReviewEvent): Promise<void> {
  return withWriteTransaction(db, () => insert(db, event));
}

/** Every answer to the cards of one deck, deleted cards included. */
export const listDeckEvents = (db: SqlDatabase, deckId: string): Promise<ReviewEvent[]> =>
  select(db, 'WHERE card_id IN (SELECT id FROM deck_cards WHERE deck_id = ?) ORDER BY answered_at, id', [deckId]);

/** The state of one card, replayed from its answers; null before its first rated one. */
export async function loadDeckCardState(db: SqlDatabase, scheduler: Scheduler, cardId: string): Promise<CardState | null> {
  const events = await select(db, 'WHERE card_id = ?', [cardId]);
  return replayEvents(scheduler, events).get(cardId) ?? null;
}

/** The rated answers to deck cards, of one local date or of all: what the daily goal and Misiones add to the path's. */
export const listRatedDeckEvents = (db: SqlDatabase, localDate: string | null = null): Promise<ReviewEvent[]> =>
  select(db, 'WHERE rating IS NOT NULL AND (? IS NULL OR local_date = ?) ORDER BY answered_at, id', [
    localDate,
    localDate,
  ] as string[]);

async function markUploaded(db: SqlDatabase, ids: readonly string[], at: Date): Promise<void> {
  if (ids.length === 0) return;
  await db.runAsync(
    `UPDATE deck_review_events SET uploaded_at = ? WHERE uploaded_at IS NULL AND id IN (${ids.map(() => '?').join(', ')})`,
    [at.toISOString(), ...ids],
  );
}

/** Sends the deck answers the server has not received. */
export function uploadPendingDeckEvents(db: SqlDatabase, send: SendEvents, now: () => Date): Promise<number> {
  return uploadInBatches(
    (limit) => select(db, 'WHERE uploaded_at IS NULL ORDER BY answered_at, id LIMIT ?', [limit]),
    send,
    (ids) => markUploaded(db, ids, now()),
    UPLOAD_BATCH_SIZE,
  );
}

/** Brings the account's deck answers onto this phone. One bad row is left out instead of failing the rest. */
export function restoreDeckEvents(
  db: SqlDatabase,
  userId: string,
  fetchPage: FetchPage,
  now: () => Date,
  pageSize: number = DOWNLOAD_PAGE_SIZE,
): Promise<void> {
  return readAfterCursor(db, userId, 'deck_review_events', fetchPage, pageSize, async (rows) => {
    const events = rows.flatMap((row) => {
      try {
        return [parseServerDeckEvent(row)];
      } catch (error) {
        console.warn('A deck answer from the server was left out.', error);
        return [];
      }
    });
    for (const event of events) await insert(db, event);
    await markUploaded(db, events.map((event) => event.id), now());
  });
}
