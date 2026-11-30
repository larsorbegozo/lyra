// What a timed run reads and writes (docs/ARCHITECTURE.md, Contrarreloj): its words, its answers, which are stored one
// by one without a rating, and, when its clock runs out, the study session it becomes.

import { personalRecord } from '@/core/contrarreloj';
import type { RunCategory, TimedClock } from '@/core/contrarreloj';
import { unratedAnswer } from '@/core/learning';
import type { FinishedSession } from '@/core/session';
import { localDateOf } from '@/core/time/local-date';
import { getDeviceId } from '@/data/device';
import { newId } from '@/data/new-id';
import { listRunAnswers, loadWordPackInfo, saveUnratedAnswer } from '@/data/review-repository';
import { loadTaughtWords } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { listFinishedRuns, saveStudySession } from '@/data/study-session-repository';
import { getWords, listAllWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';

import { MIN_RUN_WORDS } from './formats';
import type { RunFormat } from './formats';

export interface RunWords {
  /** The taught words the run asks. */
  words: StoredWord[];
  /** Every word of their pack, for wrong translations. */
  others: StoredWord[];
  targetLanguage: string;
  learnerLanguage: string;
}

/**
 * The words a run can ask: the taught ones of one pack, since a record belongs to one language pair. Null while there are
 * too few to play.
 */
export async function loadRunWords(db: SqlDatabase, now: Date): Promise<RunWords | null> {
  const taught = await loadTaughtWords(db, now, null);
  const [byId, all] = await Promise.all([
    getWords(
      db,
      taught.map((word) => word.wordId),
    ),
    listAllWords(db),
  ]);
  const found = taught.flatMap(({ wordId }) => byId.get(wordId) ?? []);
  const words = found.filter((word) => word.packId === found[0]?.packId);
  const [first] = words;
  if (first === undefined || words.length < MIN_RUN_WORDS) return null;
  const { targetLanguage, learnerLanguage } = await loadWordPackInfo(db, first.id);
  return { words, others: all.filter((word) => word.packId === first.packId), targetLanguage, learnerLanguage };
}

/** What a run of these words is compared with: the same clock, format and language pair. */
export const runCategory = (
  clock: TimedClock,
  { exerciseType }: RunFormat,
  { targetLanguage, learnerLanguage }: RunWords,
): RunCategory => ({
  clock,
  format: exerciseType,
  targetLanguage,
  learnerLanguage,
});

/**
 * The personal record of each category, null before its first finished run. `without` leaves one run out. The rows are
 * read once, however many categories are asked for.
 */
export async function loadRecords(
  db: SqlDatabase,
  categories: readonly RunCategory[],
  without?: string,
): Promise<(number | null)[]> {
  const [runs, answers] = await Promise.all([listFinishedRuns(db), listRunAnswers(db)]);
  const counted = runs.filter((run) => run.id !== without);
  return categories.map((category) => personalRecord(counted, answers, category));
}

export interface RunStore {
  /** The run's id, which its answers carry, and the seed that plans it. */
  id: string;
  /**
   * Stores one answer, given at `at`: the moment the clock counted, so replaying the stored answers gives the same
   * clock. It schedules nothing.
   */
  submit(answer: { wordId: string; correct: boolean; responseTimeMs: number }, at: Date): Promise<void>;
  /**
   * Records that the clock ran out, which makes the run a finished study session (streak, quests, record). Resolves to
   * what was recorded, or null for a run with no answer. Only for a run that reached the end of its clock.
   */
  finish(startedAt: Date): Promise<FinishedSession | null>;
}

interface RunOptions {
  db: SqlDatabase;
  now: () => Date;
  run: { exerciseType: string; clock: RunCategory['clock'] };
  words: Pick<RunWords, 'targetLanguage' | 'learnerLanguage'>;
}

export async function openRunStore({ db, now, run, words }: RunOptions): Promise<RunStore> {
  const [id, deviceId] = await Promise.all([newId(db, now()), getDeviceId(db, now())]);
  let answers = 0;
  return {
    id,
    async submit({ wordId, correct, responseTimeMs }, at) {
      const [pack, eventId] = await Promise.all([loadWordPackInfo(db, wordId), newId(db, at)]);
      const result = {
        wordId,
        correct,
        responseTimeMs,
        exerciseType: run.exerciseType,
        recallKind: 'recognition' as const,
        hintsUsed: 0,
      };
      const event = unratedAnswer(result, { eventId, at, localDate: localDateOf(at), deviceId, ...pack });
      await saveUnratedAnswer(db, { ...event, runId: id });
      answers += 1;
    },
    async finish(startedAt) {
      if (answers === 0) return null;
      const at = now();
      const session: FinishedSession = {
        id,
        startedAt: startedAt.toISOString(),
        completedAt: at.toISOString(),
        localDate: localDateOf(at),
        answers,
        deviceId,
        targetLanguage: words.targetLanguage,
        learnerLanguage: words.learnerLanguage,
        run: { clock: run.clock, format: run.exerciseType, seed: id },
      };
      await saveStudySession(db, session);
      return session;
    },
  };
}
