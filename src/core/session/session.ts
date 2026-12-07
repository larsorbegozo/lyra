// A study session (design/DESIGN.md §14, "Session"): which words, in what order, and what happens after an answer.
// Pure data in, data out. The runner in src/features/games stores the answers; this file only decides.

import type { TimedRun } from '../contrarreloj';
import type { AnswerPurpose } from '../learning';
import { shuffle } from '../random';
import { compareText } from '../text/compare';

/** A check is a word before the learner's start point: asked with no card first (Placement test, docs/ARCHITECTURE.md). */
export type SessionItemKind = 'review' | 'new' | 'check';

export interface SessionItem {
  wordId: string;
  kind: SessionItemKind;
  /** True for the second chance after a wrong answer; a game uses it to pick an easier exercise. */
  retry: boolean;
  /** Whether the first answer schedules the word. Set when the session is planned; a game never sees it. */
  purpose: AnswerPurpose;
}

/** The session sizes a learner can pick, in items (design/DESIGN.md §14). */
export const SESSION_SIZES = [10, 20, 30] as const;
export type SessionSize = (typeof SESSION_SIZES)[number];
export const DEFAULT_SESSION_SIZE: SessionSize = 20;

/** A typical pace, for telling a learner how long a size takes before there is any pace of their own. */
const SECONDS_PER_ITEM = 15;
export const estimateSessionMinutes = (size: SessionSize): number => Math.round((size * SECONDS_PER_ITEM) / 60);

/** What the learner says they know when they start (design/DESIGN.md §14, Onboarding). */
export const START_LEVELS = ['from-zero', 'know-some'] as const;
export type StartLevel = (typeof START_LEVELS)[number];

/**
 * Onboarding's first session is short, 5 to 8 words (design/DESIGN.md §14): longer for someone who knows some, half of
 * whose words are quick checks.
 */
export const firstSessionSize = (level: StartLevel): number => (level === 'know-some' ? 8 : 6);

/** Due reviews take at most this share of a session, so new words always get room. */
export const REVIEW_SHARE = 0.6;
/** A wrong word comes back this many items later (or at the end of a shorter session). */
export const RETRY_GAP = 3;

/** A word never studied, with its word group (null for a word installed before packs had groups). */
export interface NewWordCandidate {
  wordId: string;
  groupId: string | null;
}

export interface SessionCandidates {
  /** Words due for review, most overdue first. */
  dueWordIds: readonly string[];
  /** Words not yet due that wait for their second right day (docs/ARCHITECTURE.md, Word groups and keys), oldest first. */
  nextDayWordIds: readonly string[];
  /** Words never studied that are to be taught, in the order the pack teaches them. */
  newWords: readonly NewWordCandidate[];
  /** Words never studied that are to be checked, in the order to check them. */
  checkWordIds: readonly string[];
}

/**
 * Picks a session of `size` items: due reviews first (at most REVIEW_SHARE of the session), then the words waiting for
 * their second day, then checks and new words with what is left. Checks take at most half of that, and more only when
 * there are too few new words. New words are all from one group: the first that still has a word to teach. When there are
 * too few of both, more reviews fill the space rather than words of the next group; when there is not enough of any, the
 * session is shorter.
 */
export function planSession({ dueWordIds, nextDayWordIds, newWords, checkWordIds }: SessionCandidates, size: number): SessionItem[] {
  const cappedDue = Math.min(dueWordIds.length, Math.floor(size * REVIEW_SHARE));
  const nextDay = nextDayWordIds.slice(0, size - cappedDue);
  const free = size - cappedDue - nextDay.length;
  const groupId = newWords[0]?.groupId;
  const groupWords = newWords.filter((candidate) => candidate.groupId === groupId);
  const checks = checkWordIds.slice(0, Math.max(Math.floor(free / 2), free - groupWords.length));
  const fresh = groupWords.slice(0, free - checks.length).map((candidate) => candidate.wordId);
  const due = dueWordIds.slice(0, size - nextDay.length - checks.length - fresh.length);
  const items = (kind: SessionItemKind, wordIds: readonly string[]) =>
    wordIds.map((wordId): SessionItem => ({ wordId, kind, retry: false, purpose: 'study' }));
  return [...items('review', [...due, ...nextDay]), ...items('check', checks), ...items('new', fresh)];
}

/**
 * The order a session asks its items in, new each time one begins. Which words it holds does not change, and each kind
 * stays in its block (reviews, then checks, then new words). Checks keep their order, the part just before the start
 * first: a word is checked only once, so it never repeats.
 */
export function mixSession(items: readonly SessionItem[], random?: () => number): SessionItem[] {
  const kinds = [...new Set(items.map((item) => item.kind))];
  return kinds.flatMap((kind) => {
    const block = items.filter((item) => item.kind === kind);
    return kind === 'check' ? block : shuffle(block, random);
  });
}

/** The most items a Repaso asks (docs/ARCHITECTURE.md, Repaso). */
export const REPASO_SIZE = 10;

/** A taught word Repaso can ask. */
export interface RepasoCandidate {
  wordId: string;
  /** Whether Aprender would ask it today: it is due, or waits for its second day. */
  waiting: boolean;
  /** Whether it is a weak word: one in Aprendiendo. */
  weak: boolean;
  /** The chance the learner still recalls it, 0 to 1. */
  retrievability: number;
  /**
   * When it was last answered, rated or not (UTC, ISO 8601). A practice answer moves no card, so without this "Repasar
   * otra vez" would ask the same words again.
   */
  lastAnsweredAt: string;
}

/** Which turn a word gets in a Repaso: waiting words first, then weak ones, then the rest. */
const repasoTurn = ({ waiting, weak }: RepasoCandidate): number => (waiting ? 0 : weak ? 1 : 2);

/**
 * Picks a Repaso from the taught words, given in teaching order: the waiting ones first, most likely forgotten first;
 * then the weak ones, then the rest, each the longest unseen first (most likely forgotten between equals), so rounds
 * rotate. Only a waiting word's answer schedules it, so practice is never a shortcut.
 */
export function planRepaso(candidates: readonly RepasoCandidate[], size = REPASO_SIZE): SessionItem[] {
  return [...candidates]
    .sort(
      (a, b) =>
        repasoTurn(a) - repasoTurn(b) ||
        (a.waiting ? 0 : compareText(a.lastAnsweredAt, b.lastAnsweredAt)) ||
        a.retrievability - b.retrievability,
    )
    .slice(0, size)
    .map(({ wordId, waiting }) => ({ wordId, kind: 'review', retry: false, purpose: waiting ? 'study' : 'unrated' }));
}

/**
 * A session the learner finished, as `study_sessions` stores it: what the streak counts, since review events cannot say
 * that a session reached its end (docs/ARCHITECTURE.md, Streak and daily goal). Immutable, like a review event.
 */
export interface FinishedSession {
  /** UUIDv7 generated on the device. */
  id: string;
  /** UTC timestamps, ISO 8601. */
  startedAt: string;
  completedAt: string;
  /** The device's calendar date when it finished, `YYYY-MM-DD`: the day it counts for. */
  localDate: string;
  /** Answers it stored, rated or not: first tries only, except in a timed run, which stores every one. */
  answers: number;
  deviceId: string;
  /** BCP 47 codes of the pack it studied. */
  targetLanguage: string;
  learnerLanguage: string;
  /** Set when the session was a timed run that reached the end of its clock. */
  run?: TimedRun;
}

export interface SessionState {
  /** Items still to answer, in order. */
  queue: readonly SessionItem[];
  /** Answers given so far, retries included. */
  answered: number;
  /** Words whose first answer in this session was already taken, to be stored once. */
  firstAnswered: ReadonlySet<string>;
}

export function startSession(items: readonly SessionItem[]): SessionState {
  return { queue: items, answered: 0, firstAnswered: new Set() };
}

export interface RecordedAnswer {
  state: SessionState;
  /** Only the first attempt at a word in a session is stored (design/DESIGN.md §14). */
  firstAttempt: boolean;
  /** The item's purpose: whether that first attempt is rated. */
  purpose: AnswerPurpose;
}

/**
 * Takes the learner's answer for one queued word off the queue. A wrong first try brings the word back once, RETRY_GAP
 * items later, marked as a retry.
 */
export function recordAnswer(state: SessionState, wordId: string, correct: boolean): RecordedAnswer {
  const index = state.queue.findIndex((item) => item.wordId === wordId);
  if (index === -1) throw new Error(`"${wordId}" is not waiting in this session.`);
  const item = state.queue[index];
  const queue = state.queue.filter((_, i) => i !== index);
  if (!correct && !item.retry) {
    queue.splice(Math.min(index + RETRY_GAP, queue.length), 0, { ...item, retry: true });
  }
  const firstAttempt = !state.firstAnswered.has(wordId);
  const firstAnswered = firstAttempt ? new Set([...state.firstAnswered, wordId]) : state.firstAnswered;
  return { state: { queue, answered: state.answered + 1, firstAnswered }, firstAttempt, purpose: item.purpose };
}

/** Share of the session done, 0 to 1. A retry adds an item, so the bar can step back a little after a mistake. */
export function sessionProgress(state: SessionState): number {
  const total = state.answered + state.queue.length;
  return total === 0 ? 1 : state.answered / total;
}

export const isSessionComplete = (state: SessionState): boolean => state.queue.length === 0;

/** Moves a queued word, unanswered, to the end of the session: it cannot be asked the way it would be right now. */
export function deferItem(state: SessionState, wordId: string): SessionState {
  const item = state.queue.find((queued) => queued.wordId === wordId);
  if (!item) throw new Error(`"${wordId}" is not waiting in this session.`);
  return { ...state, queue: [...state.queue.filter((queued) => queued !== item), item] };
}
