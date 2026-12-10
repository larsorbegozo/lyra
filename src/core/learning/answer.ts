import { rateResult } from './rating-policy';
import type { EarlierRounds } from './rating-policy';
import type { Scheduler } from './scheduler';
import type { CardState, GameResult, Rating, ReviewEvent } from './types';

/** Everything about an answer that does not come from the game: when, where and against which pack. */
export interface AnswerContext {
  /** UUIDv7 made on the device for the new event. */
  eventId: string;
  at: Date;
  /** The learner's local calendar date at `at`, `YYYY-MM-DD`. */
  localDate: string;
  deviceId: string;
  targetLanguage: string;
  learnerLanguage: string;
  packVersion: number;
}

export interface Answer {
  /** The immutable event to append. */
  event: ReviewEvent;
  /** The card after this answer: the cached state, always equal to replaying the word's events. */
  card: CardState;
}

function eventOf(result: GameResult, rating: Rating | null, context: AnswerContext): ReviewEvent {
  return {
    id: context.eventId,
    wordId: result.wordId,
    exerciseType: result.exerciseType,
    rating,
    correct: result.correct,
    hintsUsed: result.hintsUsed,
    responseTimeMs: Math.max(0, Math.round(result.responseTimeMs)),
    answeredAt: context.at.toISOString(),
    localDate: context.localDate,
    deviceId: context.deviceId,
    targetLanguage: context.targetLanguage,
    learnerLanguage: context.learnerLanguage,
    packVersion: context.packVersion,
  };
}

/**
 * Turns a study answer (a session's) into its review event and the card's next state. The rating comes only from the
 * rating policy; the card is advanced exactly as `replayEvents` would, so the cached card can always be rebuilt from
 * events. Pass `card: null` for a word that has never been answered.
 */
export function answer(
  scheduler: Scheduler,
  card: CardState | null,
  result: GameResult,
  context: AnswerContext,
  earlier?: EarlierRounds,
): Answer {
  const rating = rateResult(result, 'study', earlier);
  const before = card ?? scheduler.newCard(result.wordId, context.at);
  return { event: eventOf(result, rating, context), card: scheduler.review(before, rating, context.at) };
}

/**
 * Turns an answer that must not schedule its word into its review event: a placement test answer, or practice of a word
 * that was not waiting. The rating policy gives it no rating, so it changes no card: it is stored as history only
 * (docs/ARCHITECTURE.md, Placement test and Repaso).
 */
export function unratedAnswer(result: GameResult, context: AnswerContext): ReviewEvent {
  return eventOf(result, rateResult(result, 'unrated'), context);
}
