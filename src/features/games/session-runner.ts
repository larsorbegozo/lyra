import { answer, createScheduler, unratedAnswer, wordState } from '@/core/learning';
import type { GameResult, Scheduler } from '@/core/learning';
import { REPASO_SIZE, isSessionComplete, mixSession, planRepaso, planSession, recordAnswer, startSession } from '@/core/session';
import type { FinishedSession, SessionItem, SessionState } from '@/core/session';
import { localDateOf } from '@/core/time/local-date';
import { getDeviceId } from '@/data/device';
import { newId } from '@/data/new-id';
import { deckCandidates } from '@/data/deck-study';
import { loadReviewNodeWordIds, loadSessionCandidates, loadTaughtWords } from '@/data/session-candidates';
import type { TaughtWord } from '@/data/session-candidates';
import { loadSessionSize } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { saveStudySession } from '@/data/study-session-repository';

import { requireDeckStudy, wordStoreOf } from './word-store';
import type { WordStore } from './word-store';

/**
 * What a session studies. Aprender: what is due and what is new right now, of the learner's session size unless given.
 * Repaso: the words already taught, of one word group or, with null, of all of them; empty when none is taught
 * (docs/ARCHITECTURE.md, Repaso). Deck: the due and new cards of one of the learner's own decks (Mis mazos).
 */
export type SessionPlan =
  | { kind: 'aprender'; size?: number; partId?: string }
  | { kind: 'repaso'; groupId: string | null }
  | { kind: 'deck'; deckId: string };

/** The deck a plan studies, or undefined for the plans over the installed packs. */
export const deckIdOf = (plan: SessionPlan): string | undefined => (plan.kind === 'deck' ? plan.deckId : undefined);

export interface SessionRunner {
  /** Plans the session right now. */
  begin(plan: SessionPlan): Promise<SessionState>;
  /**
   * Takes a game's result for one word. The first attempt at a word in a round becomes a review event, saved before
   * the session moves on, so an answer the learner saw confirmed is never lost. A study answer is saved together with
   * its updated card; an unrated one changes no card (the first two rounds of a new word are unrated; its last is
   * rated knowing how they went).
   * A retry after a mistake is practice only: it moves the session forward but stores nothing.
   */
  submit(state: SessionState, result: GameResult): Promise<SessionState>;
  /**
   * Records that the session begun last reached its end, which is what counts the day for the streak. Nothing is recorded
   * for a session with an item left or that stored no answer, and a session is recorded only once. Resolves to what was
   * recorded, or null.
   */
  finish(state: SessionState): Promise<FinishedSession | null>;
}

/**
 * The items of the next Aprender session, as `begin()` will plan them. Home uses it to say what the session holds, so
 * the card and the session can never disagree. `partId` is the part picked at a crossroads.
 */
export async function planNextSession(db: SqlDatabase, now: Date, size?: number, partId?: string): Promise<SessionItem[]> {
  const items = size ?? (await loadSessionSize(db));
  // When the path's next node is a review, Aprender teaches nothing: it is a Repaso of the words that node's parts taught.
  const reviewWordIds = await loadReviewNodeWordIds(db);
  if (reviewWordIds !== null) {
    const inReview = new Set(reviewWordIds);
    const taught = (await loadTaughtWords(db, now, null)).filter(({ wordId }) => inReview.has(wordId));
    return repasoOf(taught, await createScheduler(), now, items);
  }
  return planSession(await loadSessionCandidates(db, now, items, partId), items);
}

/**
 * A Repaso of the given taught words: waiting words first (they are rated, as in Aprender), then the weak ones, the rest
 * unrated (docs/ARCHITECTURE.md, Repaso).
 */
const repasoOf = (taught: readonly TaughtWord[], scheduler: Scheduler, at: Date, size: number): SessionItem[] =>
  planRepaso(
    taught.map(({ card, ...word }) => ({
      ...word,
      weak: wordState(card) === 'learning',
      retrievability: scheduler.retrievability(card, at),
    })),
    size,
  );

interface RunnerOptions {
  db: SqlDatabase;
  /** The current time; injected so tests control "now". */
  now: () => Date;
  /** Mixes the order of a session's words; injected so a test controls it. */
  random?: () => number;
}

/** Loads what every answer needs once (the scheduler and this device's id) and returns the runner. */
export async function openSessionRunner({ db, now, random }: RunnerOptions): Promise<SessionRunner> {
  const [scheduler, deviceId] = await Promise.all([createScheduler(), getDeviceId(db, now())]);
  /** When the session still to be recorded began; null once it is. */
  let startedAt: Date | null = null;
  /** Where the session begun last keeps its words and answers, and the deck it studies, if it is one. */
  let store: WordStore = wordStoreOf(db, undefined);
  let deckId: string | undefined;
  const planItems = async (plan: SessionPlan, at: Date): Promise<SessionItem[]> => {
    if (plan.kind === 'aprender') return planNextSession(db, at, plan.size, plan.partId);
    if (plan.kind === 'deck') {
      const [study, size] = await Promise.all([requireDeckStudy(db, scheduler, plan.deckId), loadSessionSize(db)]);
      return planSession(deckCandidates(study, at), size);
    }
    return repasoOf(await loadTaughtWords(db, at, plan.groupId), scheduler, at, REPASO_SIZE);
  };
  return {
    async begin(plan) {
      const at = now();
      startedAt = at;
      deckId = deckIdOf(plan);
      store = wordStoreOf(db, deckId);
      return startSession(mixSession(await planItems(plan, at), random));
    },
    async finish(state) {
      const [wordId] = state.firstAnswered.values();
      const began = startedAt;
      if (began === null || !isSessionComplete(state) || wordId === undefined) return null;
      startedAt = null;
      const at = now();
      const [pack, id] = await Promise.all([store.packInfo(wordId), newId(db, at)]);
      const session: FinishedSession = {
        id,
        startedAt: began.toISOString(),
        completedAt: at.toISOString(),
        localDate: localDateOf(at),
        answers: state.firstAnswered.size,
        deviceId,
        targetLanguage: pack.targetLanguage,
        learnerLanguage: pack.learnerLanguage,
        ...(deckId === undefined ? {} : { deckId }),
      };
      await saveStudySession(db, session);
      return session;
    },
    async submit(state, result) {
      const at = now();
      const recorded = recordAnswer(state, result.wordId, result.correct, result.hintsUsed > 0);
      if (recorded.firstAttempt) {
        const [pack, eventId] = await Promise.all([store.packInfo(result.wordId), newId(db, at)]);
        const context = { eventId, at, localDate: localDateOf(at), deviceId, ...pack };
        if (recorded.purpose === 'unrated') {
          await store.save(unratedAnswer(result, context), null);
        } else {
          const next = answer(scheduler, await store.card(scheduler, result.wordId), result, context, recorded.earlier);
          await store.save(next.event, next.card);
        }
      }
      return recorded.state;
    },
  };
}
