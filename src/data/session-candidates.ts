import { LEARNED_DATES, partsInTeachingOrder } from '@/core/keys';
import { isDue } from '@/core/learning';
import type { CardState } from '@/core/learning';
import { buildPath, doneNodeIds, pathState, reviewWordIds } from '@/core/path';
import { failedChecks, splitByPlacement } from '@/core/placement';
import type { NewWordCandidate, SessionCandidates } from '@/core/session';
import { addDays, localDateOf, startOfLocalDate } from '@/core/time/local-date';

import { RIGHT_DAYS, loadIntroducedAt } from './learned-words';
import { loadPackKeys } from './part-unlock-repository';
import { listCards } from './review-repository';
import type { SqlDatabase } from './sql-database';
import { loadLastSessionStartedAt } from './study-session-repository';
import { listPackLanguages } from './word-repository';

// What the next study session or Repaso can draw from, read from cards, words and the path.

/** The exercise type of a quick check, stored on its events: how its part's checks are judged. Never renamed. */
export const QUICK_CHECK_EXERCISE = 'quick-check';

/** The parts where the placement proved too high: their checks failed, so what is left of them is taught. */
export async function listFailedPartIds(db: SqlDatabase): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ part_id: string; answered: number; correct: number }>(
    `SELECT w.part_id, COUNT(*) AS answered, SUM(e.correct) AS correct
     FROM review_events e JOIN words w ON w.id = e.word_id
     WHERE e.exercise_type = ? AND w.part_id IS NOT NULL GROUP BY w.part_id`,
    [QUICK_CHECK_EXERCISE],
  );
  return new Set(rows.filter((row) => failedChecks(row.answered, row.correct)).map((row) => row.part_id));
}

/**
 * A pack's groups and the learner's place on its path, read the one way the planner, the Camino and the group screen all
 * need. A part whose placement checks failed is not skipped: its steps are taught, so only the placed parts that passed
 * count as placed. `nextNode` is the first node not done, or null when the whole path is done. `chosenPartId` is the part
 * picked at a crossroads, for the session about to be planned.
 */
export async function loadPackPath(db: SqlDatabase, packId: string, failedPartIds: ReadonlySet<string>, chosenPartId?: string) {
  const [{ groups, state, learned }, introducedAt, lastSessionStartedAt] = await Promise.all([
    loadPackKeys(db, packId),
    loadIntroducedAt(db, packId),
    loadLastSessionStartedAt(db),
  ]);
  const placed = new Set([...state.placedPartIds].filter((partId) => !failedPartIds.has(partId)));
  const nodes = buildPath(groups, { introducedAt, placedPartIds: placed, chosenPartId });
  const done = doneNodeIds(nodes, { introducedAt, placedPartIds: placed, lastSessionStartedAt });
  return { groups, state, learned, introducedAt, nodes, placed, done, nextNode: pathState(nodes, done).nextNode };
}

/** `loadPackPath` of the first installed pack that has groups, which is the one the Camino shows. Null when none has. */
export async function loadFirstPackPath(db: SqlDatabase) {
  const failed = await listFailedPartIds(db);
  for (const { packId } of await listPackLanguages(db)) {
    const path = await loadPackPath(db, packId, failed);
    if (path.groups.length > 0) return path;
  }
  return null;
}

/** The words the path's next node asks about when that node is a review, else null: Aprender then plans a review of them. */
export async function loadReviewNodeWordIds(db: SqlDatabase): Promise<string[] | null> {
  const path = await loadFirstPackPath(db);
  return path?.nextNode?.kind === 'review' ? reviewWordIds(path.nextNode, path.nodes, path.placed) : null;
}

interface UnansweredRow {
  id: string;
  group_id: string | null;
  /** The part the word opens with, or null in a pack without groups. */
  part_id: string | null;
  pack_id: string;
}

interface Unanswered {
  checkWordIds: string[];
  /** The words that may be taught now: those of the path's next step, in teaching order. */
  newWords: NewWordCandidate[];
}

/** Every word never answered, split into those to check and those to teach (`splitByPlacement`), in order. */
async function loadUnanswered(db: SqlDatabase, chosenPartId?: string): Promise<Unanswered> {
  const [unanswered, failed] = await Promise.all([
    // All of them, not the first few: which ones are checks depends on the whole list. A pack is small.
    db.getAllAsync<UnansweredRow>(
      `SELECT w.id, p.group_id, w.part_id, w.pack_id
       FROM words w
       LEFT JOIN word_parts p ON p.id = w.part_id
       WHERE w.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM cards k WHERE k.word_id = w.id)
       ORDER BY w.pack_id, w.position`,
      [],
    ),
    listFailedPartIds(db),
  ]);
  const packIds = [...new Set(unanswered.map((row) => row.pack_id))];
  const packs = await Promise.all(packIds.map((packId) => loadPackPath(db, packId, failed, chosenPartId)));
  // The words to teach now are those of the path's next step (docs/path-without-keys.md). A part whose placement checks
  // failed is not skipped: its steps are taught.
  const nextStepWordIds = new Set(packs.flatMap(({ nextNode }) => (nextNode?.kind === 'step' ? nextNode.wordIds : [])));
  const placed = new Set(packs.flatMap(({ state }) => [...state.placedPartIds]));
  const order = new Map(
    packs.flatMap(({ groups }) => partsInTeachingOrder(groups).map((part, index) => [part.id, index] as const)),
  );
  const { checks, taught } = splitByPlacement(
    unanswered.map((row) => ({
      wordId: row.id,
      groupId: row.group_id,
      partId: row.part_id,
      partOrder: order.get(row.part_id ?? '') ?? 0,
      placed: row.part_id !== null && placed.has(row.part_id),
    })),
    failed,
  );
  return {
    checkWordIds: checks.map((word) => word.wordId),
    // A word with no part (a pack without groups) is never held back.
    newWords: taught
      .filter((word) => word.partId === null || nextStepWordIds.has(word.wordId))
      .map(({ wordId, groupId }) => ({ wordId, groupId })),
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

/**
 * The words not yet learned and last answered before `today`: Aprender asks them from the next day on, due or not
 * (docs/ARCHITECTURE.md, Word groups and keys), and Repaso rates them for the same reason.
 */
const loadNextDayWords = async (db: SqlDatabase, today: string): Promise<UnlearnedWord[]> =>
  (await loadUnlearned(db)).filter((word) => word.last_date < today);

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
  const nextDayAt = new Map(unlearned.map((word) => [word.word_id, startOfLocalDate(addDays(word.last_date, 1)).toISOString()]));
  const dueAts = cards.map(({ word_id, due_at }) => {
    const sooner = nextDayAt.get(word_id);
    return sooner !== undefined && sooner < due_at ? sooner : due_at;
  });
  return { dueAts, hasNewWords: checkWordIds.length + newWords.length > 0 };
}

/**
 * What a session can draw from: words due by `now` (most overdue first), words not due that wait for their second day,
 * words never studied to teach (the path's next step) and to check (parts the placement test opened), at most
 * `limit` of each. Words dropped from their pack are left out.
 */
export async function loadSessionCandidates(db: SqlDatabase, now: Date, limit: number, chosenPartId?: string): Promise<SessionCandidates> {
  const [due, nextDay, { checkWordIds, newWords }] = await Promise.all([
    db.getAllAsync<{ word_id: string }>(
      `SELECT c.word_id FROM cards c JOIN words w ON w.id = c.word_id
       WHERE w.deleted_at IS NULL AND c.due_at <= ? ORDER BY c.due_at, c.word_id LIMIT ?`,
      [now.toISOString(), limit],
    ),
    loadNextDayWords(db, localDateOf(now)),
    loadUnanswered(db, chosenPartId),
  ]);
  return {
    dueWordIds: due.map((row) => row.word_id),
    // Those already due are among the due words.
    nextDayWordIds: nextDay
      .filter((word) => word.due_at > now.toISOString())
      .slice(0, limit)
      .map((word) => word.word_id),
    newWords: newWords.slice(0, limit),
    checkWordIds: checkWordIds.slice(0, limit),
  };
}

/** A taught word Repaso can ask, with its card. */
export interface TaughtWord {
  wordId: string;
  card: CardState;
  /** Whether Aprender would ask it today: due, or waiting for its second day. */
  waiting: boolean;
  /** When it was last answered, rated or not. */
  lastAnsweredAt: string;
}

/**
 * The words already taught or checked (they have a card), of one word group or, with null, of every installed word, in
 * pack order. Words dropped from their pack are left out.
 */
export async function loadTaughtWords(db: SqlDatabase, now: Date, groupId: string | null): Promise<TaughtWord[]> {
  const [rows, cards, nextDay] = await Promise.all([
    // Only words with an answer; those with a card are the taught ones.
    db.getAllAsync<{ id: string; last_answered_at: string }>(
      `SELECT w.id, MAX(e.answered_at) AS last_answered_at
       FROM words w
       JOIN review_events e ON e.word_id = w.id
       LEFT JOIN word_parts p ON p.id = w.part_id
       WHERE w.deleted_at IS NULL AND (? IS NULL OR p.group_id = ?)
       GROUP BY w.id
       ORDER BY w.pack_id, w.position`,
      [groupId, groupId],
    ),
    listCards(db),
    loadNextDayWords(db, localDateOf(now)),
  ]);
  const nextDayIds = new Set(nextDay.map((word) => word.word_id));
  return rows.flatMap(({ id, last_answered_at: lastAnsweredAt }) => {
    const card = cards.get(id);
    if (card === undefined) return [];
    return [{ wordId: id, card, waiting: isDue(card, now) || nextDayIds.has(id), lastAnsweredAt }];
  });
}
