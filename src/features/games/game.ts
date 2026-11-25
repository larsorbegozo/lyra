// The contract every game fulfils, so the session can show any word through any game without knowing which one it is.
// A game is a definition (what it is, which words it can show, how it plans and draws a round), registered in
// `registry.ts`. Adding a game means a folder under src/features/games and a line in the registry; src/core never changes.

import { createElement } from 'react';
import type { ComponentType, ReactElement } from 'react';

import type { GameResult, RecallKind } from '@/core/learning';
import type { SessionItem } from '@/core/session';
import type { StoredWord } from '@/data/word-repository';

/** What a session item asks of a game: a word met for the first time, a due review, or the second chance after a mistake. */
export type ItemRole = 'new' | 'review' | 'retry';

export const roleOf = (item: SessionItem): ItemRole => (item.retry ? 'retry' : item.kind);

/** What a game may take into account when sizing and planning a round. */
export interface RoundContext {
  /** The system font scale: larger text, fewer things on screen. */
  fontScale: number;
}

/** A board's answer for one rated word. The game's identity is added by `defineGame`, so it can never be misstated. */
export type BoardAnswer = Omit<GameResult, 'exerciseType' | 'recallKind'>;

export interface BoardProps<Round> {
  round: Round;
  /** Called once per rated word, when the learner has answered it. */
  onAnswer: (answer: BoardAnswer) => void;
  /** Called once the round is over and its last animation has finished. */
  onComplete: () => void;
}

export interface GameDefinition<Round> {
  /** Stored on every event this game produces (for example `word-match`). Never renamed once shipped. */
  exerciseType: string;
  /** Recognition can earn at most Good; only unaided production can earn Easy (src/core/learning/rating-policy.ts). */
  recallKind: RecallKind;
  /** The kinds of item this game is used for. */
  roles: readonly ItemRole[];
  /** Whether this game can show a word with the data it has (for example, an example sentence that contains it). */
  accepts: (word: StoredWord) => boolean;
  /** How many of `candidates` (the next queued words this game accepts, in order, at least one) one round takes. */
  roundSize: (candidates: readonly StoredWord[], context: RoundContext) => number;
  /**
   * Builds a round for `words`. `others` are pack words outside the round, for distractors or unrated fillers; a game
   * must never rate one of them.
   */
  planRound: (words: readonly StoredWord[], others: readonly StoredWord[], context: RoundContext) => Round;
  Board: ComponentType<BoardProps<Round>>;
}

/** A planned round of some game, ready to draw. */
export interface GameRound {
  exerciseType: string;
  /** The session words this round rates, in queue order. */
  wordIds: readonly string[];
  render: (props: { onResult: (result: GameResult) => void; onComplete: () => void }) => ReactElement;
}

/** A registered game, with its round type hidden so games of different shapes share one list. */
export interface Game {
  exerciseType: string;
  recallKind: RecallKind;
  roles: readonly ItemRole[];
  accepts: (word: StoredWord) => boolean;
  roundSize: (candidates: readonly StoredWord[], context: RoundContext) => number;
  plan: (words: readonly StoredWord[], others: readonly StoredWord[], context: RoundContext) => GameRound;
}

export function defineGame<Round>(definition: GameDefinition<Round>): Game {
  const { exerciseType, recallKind, roles, accepts, roundSize, planRound, Board } = definition;
  return {
    exerciseType,
    recallKind,
    roles,
    accepts,
    roundSize,
    plan(words, others, context) {
      const round = planRound(words, others, context);
      const wordIds = words.map((word) => word.id);
      const onAnswerFor = (onResult: (result: GameResult) => void) => (answer: BoardAnswer) => {
        if (!wordIds.includes(answer.wordId)) {
          throw new Error(`${exerciseType} answered "${answer.wordId}", which this round does not rate.`);
        }
        onResult({ ...answer, exerciseType, recallKind });
      };
      return {
        exerciseType,
        wordIds,
        render: ({ onResult, onComplete }) =>
          createElement(Board, { round, onAnswer: onAnswerFor(onResult), onComplete }),
      };
    },
  };
}
