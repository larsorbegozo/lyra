import { failedChecks, splitByPlacement } from '@/core/placement';
import type { SplitWords } from '@/core/placement';
import type { SessionCandidates } from '@/core/session';

import type { SqlDatabase } from './sql-database';

// What the next study session can draw from, read from cards, words and the learner's placement.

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
}

/** Every word never answered, split into those to check and those to teach (`splitByPlacement`), in order. */
async function loadUnanswered(db: SqlDatabase): Promise<SplitWords> {
  const [unanswered, failed] = await Promise.all([
    // All of them, not the first few: which ones are checks depends on the whole list. A pack is small.
    db.getAllAsync<UnansweredRow>(
      `SELECT w.id, w.chapter_id, c.position, COALESCE(c.position < start.position, 0) AS before_start
       FROM words w
       LEFT JOIN chapters c ON c.id = w.chapter_id
       LEFT JOIN chapters start ON start.id = (SELECT p.start_chapter_id FROM placements p
         WHERE p.pack_id = w.pack_id ORDER BY p.decided_at DESC, p.id DESC LIMIT 1)
       WHERE w.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM cards k WHERE k.word_id = w.id)
       ORDER BY w.pack_id, w.position`,
      [],
    ),
    listFailedChapterIds(db),
  ]);
  return splitByPlacement(
    unanswered.map((row) => ({
      wordId: row.id,
      chapterId: row.chapter_id,
      chapterPosition: row.position,
      beforeStart: row.before_start === 1,
    })),
    failed,
  );
}

/** The words still to be checked, for screens that name them apart. */
export const loadCheckWordIds = async (db: SqlDatabase): Promise<Set<string>> =>
  new Set((await loadUnanswered(db)).checkWordIds);

/** What waits for the learner over the coming days: when each studied word is due, and whether words are left to meet. */
export async function loadWaitingWork(db: SqlDatabase): Promise<{ dueAts: string[]; hasNewWords: boolean }> {
  const [due, { checkWordIds, newWords }] = await Promise.all([
    db.getAllAsync<{ due_at: string }>(
      'SELECT c.due_at FROM cards c JOIN words w ON w.id = c.word_id WHERE w.deleted_at IS NULL',
      [],
    ),
    loadUnanswered(db),
  ]);
  return { dueAts: due.map((row) => row.due_at), hasNewWords: checkWordIds.length + newWords.length > 0 };
}

/**
 * What a session can draw from: words due by `now` (most overdue first), words never studied to teach (in pack order) and
 * to check (before the pack's start point), at most `limit` of each. Words dropped from their pack are left out.
 */
export async function loadSessionCandidates(db: SqlDatabase, now: Date, limit: number): Promise<SessionCandidates> {
  const [due, { checkWordIds, newWords }] = await Promise.all([
    db.getAllAsync<{ word_id: string }>(
      `SELECT c.word_id FROM cards c JOIN words w ON w.id = c.word_id
       WHERE w.deleted_at IS NULL AND c.due_at <= ? ORDER BY c.due_at, c.word_id LIMIT ?`,
      [now.toISOString(), limit],
    ),
    loadUnanswered(db),
  ]);
  return {
    dueWordIds: due.map((row) => row.word_id),
    newWords: newWords.slice(0, limit),
    checkWordIds: checkWordIds.slice(0, limit),
  };
}
