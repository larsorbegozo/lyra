import { LEARNED_DATES } from '@/core/keys';
import { failedChecks, splitByPlacement } from '@/core/placement';
import type { NewWordCandidate, SessionCandidates } from '@/core/session';
import { addDays, localDateOf } from '@/core/time/local-date';

import { RIGHT_DAYS } from './part-unlock-repository';

import type { SqlDatabase } from './sql-database';

// What the next study session can draw from, read from cards, words, opened parts and the learner's placement.

/** The exercise type of a quick check, stored on its events: how its chapter's checks are judged. Never renamed. */
export const QUICK_CHECK_EXERCISE = 'quick-check';

/** The chapters where the placement proved too high: their checks failed, so what is left of them is taught. */
async function listFailedChapterIds(db: SqlDatabase): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ chapter_id: string; answered: number; correct: number }>(
    `SELECT w.chapter_id, COUNT(*) AS answered, SUM(e.correct) AS correct
     FROM review_events e JOIN words w ON w.id = e.word_id
     WHERE e.exercise_type = ? AND w.chapter_id IS NOT NULL GROUP BY w.chapter_id`,
    [QUICK_CHECK_EXERCISE],
  );
  return new Set(rows.filter((row) => failedChecks(row.answered, row.correct)).map((row) => row.chapter_id));
}

interface UnansweredRow {
  id: string;
  chapter_id: string | null;
  position: number | null;
  /** 1 when the word's chapter comes before the one its pack's latest placement starts at. */
  before_start: number;
  group_id: string | null;
  /** 1 when the word's part is open, so it may be taught. */
  open: number;
}

/**
 * Whether part `p` of group `g` is open: it was unlocked. Until the learner has opened anything in a pack, the first part
 * of each group the pack suggests counts as open; nothing is stored for that.
 */
const OPEN_PART = `(EXISTS (SELECT 1 FROM part_unlocks u WHERE u.part_id = p.id)
  OR (g.suggested = 1 AND p.position = 0 AND NOT EXISTS (SELECT 1 FROM part_unlocks u WHERE u.pack_id = p.pack_id)))`;

interface Unanswered {
  checkWordIds: string[];
  /** The words that may be taught now: those of open parts, in teaching order. */
  newWords: NewWordCandidate[];
}

/** Every word never answered, split into those to check and those to teach (`splitByPlacement`), in order. */
async function loadUnanswered(db: SqlDatabase): Promise<Unanswered> {
  const [unanswered, failed] = await Promise.all([
    // All of them, not the first few: which ones are checks depends on the whole list. A pack is small.
    db.getAllAsync<UnansweredRow>(
      `SELECT w.id, w.chapter_id, c.position, COALESCE(c.position < start.position, 0) AS before_start,
         g.id AS group_id, COALESCE(${OPEN_PART}, 1) AS open
       FROM words w
       LEFT JOIN chapters c ON c.id = w.chapter_id
       LEFT JOIN chapters start ON start.id = (SELECT p.start_chapter_id FROM placements p
         WHERE p.pack_id = w.pack_id ORDER BY p.decided_at DESC, p.id DESC LIMIT 1)
       LEFT JOIN word_parts p ON p.id = w.part_id
       LEFT JOIN word_groups g ON g.id = p.group_id
       WHERE w.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM cards k WHERE k.word_id = w.id)
       ORDER BY w.pack_id, w.position`,
      [],
    ),
    listFailedChapterIds(db),
  ]);
  const { checkWordIds, newWords } = splitByPlacement(
    unanswered.map((row) => ({
      wordId: row.id,
      chapterId: row.chapter_id,
      chapterPosition: row.position,
      beforeStart: row.before_start === 1,
    })),
    failed,
  );
  const open = new Map(unanswered.filter((row) => row.open === 1).map((row) => [row.id, row.group_id]));
  return {
    checkWordIds,
    newWords: newWords.flatMap(({ wordId }) => {
      const groupId = open.get(wordId);
      return groupId === undefined ? [] : [{ wordId, groupId }];
    }),
  };
}

interface UnlearnedWord {
  word_id: string;
  due_at: string;
  /** The last local date it got a rated answer. */
  last_date: string;
}

/** The studied words not yet learned, the longest studied first: each comes back the day after it was last answered. */
const loadUnlearned = (db: SqlDatabase): Promise<UnlearnedWord[]> =>
  db.getAllAsync<UnlearnedWord>(
    `SELECT e.word_id, k.due_at, MAX(e.local_date) AS last_date
     FROM review_events e
     JOIN cards k ON k.word_id = e.word_id
     JOIN words w ON w.id = e.word_id
     WHERE w.deleted_at IS NULL AND e.rating IS NOT NULL
     GROUP BY e.word_id
     HAVING ${RIGHT_DAYS} < ?
     ORDER BY MIN(e.answered_at), e.word_id`,
    [LEARNED_DATES],
  );

/** The first moment of a local date, UTC ISO 8601. */
const startOfDay = (localDate: string): string => {
  const [year, month, day] = localDate.split('-').map(Number);
  return new Date(year, month - 1, day).toISOString();
};

/** The words still to be checked, for screens that name them apart. */
export const loadCheckWordIds = async (db: SqlDatabase): Promise<Set<string>> =>
  new Set((await loadUnanswered(db)).checkWordIds);

/** What waits for the learner over the coming days: when each studied word is due, and whether words are left to meet. */
export async function loadWaitingWork(db: SqlDatabase): Promise<{ dueAts: string[]; hasNewWords: boolean }> {
  const [cards, unlearned, { checkWordIds, newWords }] = await Promise.all([
    db.getAllAsync<{ word_id: string; due_at: string }>(
      'SELECT c.word_id, c.due_at FROM cards c JOIN words w ON w.id = c.word_id WHERE w.deleted_at IS NULL',
      [],
    ),
    loadUnlearned(db),
    loadUnanswered(db),
  ]);
  // A word not yet learned waits from the next day on, even before it is due.
  const nextDayAt = new Map(unlearned.map((word) => [word.word_id, startOfDay(addDays(word.last_date, 1))]));
  const dueAts = cards.map(({ word_id, due_at }) => {
    const sooner = nextDayAt.get(word_id);
    return sooner !== undefined && sooner < due_at ? sooner : due_at;
  });
  return { dueAts, hasNewWords: checkWordIds.length + newWords.length > 0 };
}

/**
 * What a session can draw from: words due by `now` (most overdue first), words not due that wait for their second day,
 * words never studied to teach (from open parts, in pack order) and to check (before the pack's start point), at most
 * `limit` of each. Words dropped from their pack are left out.
 */
export async function loadSessionCandidates(db: SqlDatabase, now: Date, limit: number): Promise<SessionCandidates> {
  const [due, unlearned, { checkWordIds, newWords }] = await Promise.all([
    db.getAllAsync<{ word_id: string }>(
      `SELECT c.word_id FROM cards c JOIN words w ON w.id = c.word_id
       WHERE w.deleted_at IS NULL AND c.due_at <= ? ORDER BY c.due_at, c.word_id LIMIT ?`,
      [now.toISOString(), limit],
    ),
    loadUnlearned(db),
    loadUnanswered(db),
  ]);
  const today = localDateOf(now);
  return {
    dueWordIds: due.map((row) => row.word_id),
    nextDayWordIds: unlearned
      .filter((word) => word.last_date < today && word.due_at > now.toISOString())
      .slice(0, limit)
      .map((word) => word.word_id),
    newWords: newWords.slice(0, limit),
    checkWordIds: checkWordIds.slice(0, limit),
  };
}
