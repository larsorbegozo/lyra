import type { RunAnswer } from '@/core/contrarreloj';
import type { CardPhase, CardState, Rating, ReviewEvent, SchedulerMemory } from '@/core/learning';

import type { SqlDatabase } from './sql-database';
import { withWriteTransaction } from './write-transaction';

interface CardRow {
  word_id: string;
  phase: string;
  due_at: string;
  last_review_at: string | null;
  reps: number;
  lapses: number;
  memory: string;
}

interface EventRow {
  id: string;
  word_id: string;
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
  pack_version: number;
  run_id: string | null;
}

const PHASES: readonly CardPhase[] = ['new', 'learning', 'review', 'relearning'];
const RATINGS: readonly Rating[] = ['again', 'hard', 'good', 'easy'];
const SCHEDULE_STATUSES: readonly SchedulerMemory['scheduleStatus'][] = ['new', 'learning', 'review'];

function oneOf<T extends string>(allowed: readonly T[], value: string, what: string): T {
  const match = allowed.find((item) => item === value);
  if (match === undefined) throw new Error(`Stored ${what} "${value}" is not one of ${allowed.join(', ')}.`);
  return match;
}

function parseMemory(raw: string, wordId: string): SchedulerMemory {
  const value: unknown = JSON.parse(raw);
  if (typeof value !== 'object' || value === null) throw new Error(`Card "${wordId}" has no scheduler memory.`);
  const field = (key: string): unknown => (value as Record<string, unknown>)[key];
  const number = (key: string): number => {
    const found = field(key);
    if (typeof found !== 'number') throw new Error(`Card "${wordId}" has a bad scheduler memory (${key}).`);
    return found;
  };
  return {
    stability: number('stability'),
    stabilityFast: number('stabilityFast'),
    difficulty: number('difficulty'),
    scheduledDays: number('scheduledDays'),
    learningStep: number('learningStep'),
    scheduleStatus: oneOf(SCHEDULE_STATUSES, String(field('scheduleStatus')), 'schedule status'),
  };
}

const EVENT_COLUMNS = `id, word_id, exercise_type, rating, correct, hints_used, response_time_ms, answered_at, local_date,
  device_id, target_language, learner_language, pack_version, run_id`;

function cardFromRow(row: CardRow): CardState {
  return {
    wordId: row.word_id,
    phase: oneOf(PHASES, row.phase, 'card phase'),
    dueAt: row.due_at,
    lastReviewAt: row.last_review_at,
    reps: row.reps,
    lapses: row.lapses,
    memory: parseMemory(row.memory, row.word_id),
  };
}

function eventFromRow(row: EventRow): ReviewEvent {
  return {
    id: row.id,
    wordId: row.word_id,
    exerciseType: row.exercise_type,
    rating: row.rating === null ? null : oneOf(RATINGS, row.rating, 'rating'),
    correct: row.correct === 1,
    hintsUsed: row.hints_used,
    responseTimeMs: row.response_time_ms,
    answeredAt: row.answered_at,
    localDate: row.local_date,
    deviceId: row.device_id,
    targetLanguage: row.target_language,
    learnerLanguage: row.learner_language,
    packVersion: row.pack_version,
    ...(row.run_id === null ? {} : { runId: row.run_id }),
  };
}

/** How far the learner is with one word, for choosing the game that shows it. */
export interface WordProgress {
  /** The card has left the learning phase (a lapsed card is relearning, so it has not). */
  graduated: boolean;
  /** The latest study answer, or null when there is none. A placement answer taught nothing, so it is not one. */
  lastAnswer: Pick<ReviewEvent, 'exerciseType' | 'correct' | 'hintsUsed'> | null;
  /** The exercise of the latest study answer from a game that needs listening, or null when there is none. */
  lastHeard: string | null;
}

interface ProgressRow {
  word_id: string;
  phase: string;
  exercise_type: string | null;
  correct: number | null;
  hints_used: number | null;
  heard_exercise_type: string | null;
}

/**
 * The progress of these words. A word never answered has no entry. `listeningTypes` are the exercise types of the games
 * that need listening, as the caller's game registry says.
 */
export async function loadWordProgress(
  db: SqlDatabase,
  wordIds: readonly string[],
  listeningTypes: readonly string[],
): Promise<Map<string, WordProgress>> {
  if (wordIds.length === 0) return new Map();
  const rows = await db.getAllAsync<ProgressRow>(
    `SELECT c.word_id, c.phase, e.exercise_type, e.correct, e.hints_used,
       (SELECT exercise_type FROM review_events
        WHERE word_id = c.word_id AND rating IS NOT NULL AND exercise_type IN (${listeningTypes.map(() => '?').join(', ')})
        ORDER BY answered_at DESC, id DESC LIMIT 1) AS heard_exercise_type
     FROM cards c
     LEFT JOIN review_events e ON e.id =
       (SELECT id FROM review_events WHERE word_id = c.word_id AND rating IS NOT NULL
        ORDER BY answered_at DESC, id DESC LIMIT 1)
     WHERE c.word_id IN (${wordIds.map(() => '?').join(', ')})`,
    [...listeningTypes, ...wordIds],
  );
  return new Map(
    rows.map((row) => [
      row.word_id,
      {
        graduated: row.phase === 'review',
        lastAnswer:
          row.exercise_type === null
            ? null
            : { exerciseType: row.exercise_type, correct: row.correct === 1, hintsUsed: row.hints_used ?? 0 },
        lastHeard: row.heard_exercise_type,
      },
    ]),
  );
}

/** The cached card of a word, or null when it has never been answered. */
export async function loadCard(db: SqlDatabase, wordId: string): Promise<CardState | null> {
  const row = await db.getFirstAsync<CardRow>(
    'SELECT word_id, phase, due_at, last_review_at, reps, lapses, memory FROM cards WHERE word_id = ?',
    [wordId],
  );
  return row ? cardFromRow(row) : null;
}

/** The pack a word belongs to, as stamped on its review events. */
export interface WordPackInfo {
  targetLanguage: string;
  learnerLanguage: string;
  packVersion: number;
}

export async function loadWordPackInfo(db: SqlDatabase, wordId: string): Promise<WordPackInfo> {
  const row = await db.getFirstAsync<{ target_language: string; learner_language: string; version: number }>(
    `SELECT p.target_language, p.learner_language, p.version FROM words w JOIN word_packs p ON p.id = w.pack_id
     WHERE w.id = ?`,
    [wordId],
  );
  if (!row) throw new Error(`Word "${wordId}" is not installed.`);
  return { targetLanguage: row.target_language, learnerLanguage: row.learner_language, packVersion: row.version };
}

/**
 * Appends a review event and stores the card it produced, in one transaction: either both are saved or neither is,
 * so the cached card never runs ahead of (or behind) the events it is derived from.
 */
export async function saveAnswer(db: SqlDatabase, event: ReviewEvent, card: CardState): Promise<void> {
  if (event.wordId !== card.wordId) throw new Error('An answer and its card must be for the same word.');
  await withWriteTransaction(db, async () => {
    await insertEvent(db, event);
    await saveCard(db, card);
  });
}

/**
 * Appends an unrated answer (placement or practice only): it changes no card, so there is no card to save with it.
 * A rated event is refused here, so a card can never fall behind its events.
 */
export async function saveUnratedAnswer(db: SqlDatabase, event: ReviewEvent): Promise<void> {
  if (event.rating !== null) throw new Error('Only an answer with no rating is saved without its card.');
  await withWriteTransaction(db, () => insertEvent(db, event));
}

/** Appends one review event. Callers wrap it in a transaction together with the card it changes. */
export async function insertEvent(db: SqlDatabase, event: ReviewEvent): Promise<void> {
  await db.runAsync(
    `INSERT INTO review_events (${EVENT_COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      event.packVersion,
      event.runId ?? null,
    ],
  );
}

/** Stores a word's card, replacing the one there. The card is a cache of its events, never the source of truth. */
export async function saveCard(db: SqlDatabase, card: CardState): Promise<void> {
  await db.runAsync(
    `INSERT INTO cards (word_id, phase, due_at, last_review_at, reps, lapses, memory) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (word_id) DO UPDATE SET phase = excluded.phase, due_at = excluded.due_at,
       last_review_at = excluded.last_review_at, reps = excluded.reps, lapses = excluded.lapses,
       memory = excluded.memory`,
    [card.wordId, card.phase, card.dueAt, card.lastReviewAt, card.reps, card.lapses, JSON.stringify(card.memory)],
  );
}

/** Every stored review event, for rebuilding cards (replay) and, later, for sync. */
export async function listReviewEvents(db: SqlDatabase): Promise<ReviewEvent[]> {
  const rows = await db.getAllAsync<EventRow>(
    `SELECT ${EVENT_COLUMNS} FROM review_events ORDER BY answered_at, id`,
    [],
  );
  return rows.map(eventFromRow);
}

/** The local date of the first answer ever recorded, or null before any. */
export async function loadFirstAnswerDate(db: SqlDatabase): Promise<string | null> {
  const row = await db.getFirstAsync<{ first: string | null }>('SELECT MIN(local_date) AS first FROM review_events', []);
  return row?.first ?? null;
}

/** Every answer given on one local calendar date. */
export async function listEventsOfDate(db: SqlDatabase, localDate: string): Promise<ReviewEvent[]> {
  const rows = await db.getAllAsync<EventRow>(`SELECT ${EVENT_COLUMNS} FROM review_events WHERE local_date = ?`, [
    localDate,
  ]);
  return rows.map(eventFromRow);
}

/** Every answer given in a timed run, finished or not: what scores and records are derived from. */
export async function listRunAnswers(db: SqlDatabase): Promise<RunAnswer[]> {
  const rows = await db.getAllAsync<{ run_id: string; correct: number }>(
    'SELECT run_id, correct FROM review_events WHERE run_id IS NOT NULL',
    [],
  );
  return rows.map((row) => ({ runId: row.run_id, correct: row.correct === 1 }));
}

/** Every cached card, keyed by word id. */
export async function listCards(db: SqlDatabase): Promise<Map<string, CardState>> {
  const rows = await db.getAllAsync<CardRow>(
    'SELECT word_id, phase, due_at, last_review_at, reps, lapses, memory FROM cards',
    [],
  );
  return new Map(rows.map((row) => [row.word_id, cardFromRow(row)]));
}

/** The latest answers to one word, newest first, for its history. */
export async function listWordEvents(db: SqlDatabase, wordId: string, limit: number): Promise<ReviewEvent[]> {
  const rows = await db.getAllAsync<EventRow>(
    `SELECT ${EVENT_COLUMNS} FROM review_events WHERE word_id = ? ORDER BY answered_at DESC, id DESC LIMIT ?`,
    [wordId, limit],
  );
  return rows.map(eventFromRow);
}

/** The oldest events the server has not received yet, at most `limit`, in the order they were answered. */
export async function listUnuploadedEvents(db: SqlDatabase, limit: number): Promise<ReviewEvent[]> {
  const rows = await db.getAllAsync<EventRow>(
    `SELECT ${EVENT_COLUMNS} FROM review_events e
     WHERE NOT EXISTS (SELECT 1 FROM event_uploads u WHERE u.event_id = e.id)
     ORDER BY answered_at, id LIMIT ?`,
    [limit],
  );
  return rows.map(eventFromRow);
}

/** Records that the server has these events. Marking one twice is harmless. */
export async function markEventsUploaded(db: SqlDatabase, eventIds: readonly string[], uploadedAt: string): Promise<void> {
  if (eventIds.length === 0) return;
  const rows = eventIds.map(() => '(?, ?)').join(', ');
  await db.runAsync(
    `INSERT OR IGNORE INTO event_uploads (event_id, uploaded_at) VALUES ${rows}`,
    eventIds.flatMap((id) => [id, uploadedAt]),
  );
}

/** Every answer to one word, oldest first: what its card is rebuilt from. */
export async function listEventsOfWord(db: SqlDatabase, wordId: string): Promise<ReviewEvent[]> {
  const rows = await db.getAllAsync<EventRow>(
    `SELECT ${EVENT_COLUMNS} FROM review_events WHERE word_id = ? ORDER BY answered_at, id`,
    [wordId],
  );
  return rows.map(eventFromRow);
}
