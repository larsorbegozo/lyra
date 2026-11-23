import { DefaultScheduler, Rating as FsrsRating, State } from 'ts-fsrs';
import type { DefaultSchedulerCard, DefaultSchedulerCardInput } from 'ts-fsrs';

import type { CardPhase, CardState, Rating } from './types';

// The only file in the project that imports ts-fsrs (CLAUDE.md). Everything outside converts through CardState.

type FsrsCard = DefaultSchedulerCard;

const GRADES = {
  again: FsrsRating.Again,
  hard: FsrsRating.Hard,
  good: FsrsRating.Good,
  easy: FsrsRating.Easy,
} as const;

const PHASES: Record<number, CardPhase> = {
  [State.New]: 'new',
  [State.Learning]: 'learning',
  [State.Review]: 'review',
  [State.Relearning]: 'relearning',
};

const STATES: Record<CardPhase, State> = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};

export interface Scheduler {
  newCard(wordId: string, now: Date): CardState;
  review(card: CardState, rating: Rating, at: Date): CardState;
}

function fromFsrs(wordId: string, card: FsrsCard): CardState {
  return {
    wordId,
    phase: PHASES[card.state] ?? 'new',
    dueAt: card.dueAt.toISOString(),
    lastReviewAt: card.lastReviewAt ? card.lastReviewAt.toISOString() : null,
    reps: card.reps,
    lapses: card.lapses,
    memory: {
      stability: card.stability,
      stabilityFast: card.stabilityFast,
      difficulty: card.difficulty,
      scheduledDays: card.scheduledDays,
      learningStep: card.learningStep,
      scheduleStatus: card.scheduleStatus,
    },
  };
}

function toFsrs(card: CardState): DefaultSchedulerCardInput {
  return {
    cardId: card.wordId,
    state: STATES[card.phase],
    dueAt: new Date(card.dueAt),
    lastReviewAt: card.lastReviewAt ? new Date(card.lastReviewAt) : null,
    reps: card.reps,
    lapses: card.lapses,
    stability: card.memory.stability,
    stabilityFast: card.memory.stabilityFast,
    difficulty: card.memory.difficulty,
    scheduledDays: card.memory.scheduledDays,
    learningStep: card.memory.learningStep,
    scheduleStatus: card.memory.scheduleStatus,
  };
}

/**
 * Fuzz is always off, so replaying the same events on any device gives identical card state.
 * Never enable it without a seeded generator and a replay test.
 */
export async function createScheduler(): Promise<Scheduler> {
  const scheduler = await DefaultScheduler({ enableFuzz: false });
  return {
    newCard(wordId, now) {
      return fromFsrs(wordId, scheduler.newCard({ now, cardId: wordId }));
    },
    review(card, rating, at) {
      const result = scheduler.review({ card: toFsrs(card), grade: GRADES[rating], now: at });
      return fromFsrs(card.wordId, result.card);
    },
  };
}
