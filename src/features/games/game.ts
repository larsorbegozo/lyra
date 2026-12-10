// The contract every game fulfils, so the session can show any word through any game without knowing which one it is.
// A game is a definition (what it is, which words it can show, how it plans and draws a round), registered in
// `registry.ts`. Adding a game means a folder under src/features/games and a line in the registry; src/core never changes.

import { createElement } from 'react';
import type { ComponentType, ReactElement } from 'react';

import type { GameResult, RecallKind } from '@/core/learning';
import type { WordProgress } from '@/data/review-repository';
import type { StoredWord } from '@/data/word-repository';

/**
 * What a session item asks of a game: one of the three rounds of a new word (recognise it, meet it in context or by ear,
 * produce it), a due review, a quick check of a word before the start point, or the second chance after a mistake.
 */
export type ItemRole = 'new-recognize' | 'new-context' | 'new-produce' | 'review' | 'check' | 'retry';

/** What a game may take into account when sizing and planning a round. */
export interface RoundContext {
  /** The system font scale: larger text, fewer things on screen. */
  fontScale: number;
  /** Every word the learner can study, for games that must know which other answers exist. Never rated. */
  allWords: readonly StoredWord[];
}

/** A board's answer for one rated word. The game's identity is added by `defineGame`, so it can never be misstated. */
export type BoardAnswer = Omit<GameResult, 'exerciseType' | 'recallKind'>;

/** Called once per rated word, when the learner has answered it. */
export type OnAnswer = (answer: BoardAnswer) => void;

export interface BoardProps<Round> {
  round: Round;
  onAnswer: OnAnswer;
  /** Called once the round is over and its last animation has finished. */
  onComplete: () => void;
  /** For a board that needs the learner to hear: they cannot right now. Called instead of answering. */
  onCannotListen: () => void;
  /**
   * Whether a word's recording may play without a tap ("Audio de palabras nuevas" in Ajustes, design/DESIGN.md §7). A
   * board that plays one by itself as a courtesy checks it; a board whose question is the recording does not.
   */
  autoplayAudio: boolean;
}

export interface GameDefinition<Round> {
  /** Stored on every event this game produces (for example `word-match`). Never renamed once shipped. */
  exerciseType: string;
  /** Recognition can earn at most Good; only unaided production can earn Easy (src/core/learning/rating-policy.ts). */
  recallKind: RecallKind;
  /** The kinds of item this game is used for. */
  roles: readonly ItemRole[];
  /** The game cannot be played without sound, so it is left out when the learner turns listening off. */
  needsListening?: boolean;
  /**
   * Whether this game can be used for a word: the data it needs (for example, an example sentence that contains it) and
   * how far the learner was with it when the session began.
   */
  accepts: (word: StoredWord, progress: WordProgress) => boolean;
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
  render: (
    props: { onResult: (result: GameResult) => void } & Pick<BoardProps<unknown>, 'onComplete' | 'onCannotListen' | 'autoplayAudio'>,
  ) => ReactElement;
}

/** A registered game, with its round type hidden so games of different shapes share one list. */
export type Game = Pick<
  GameDefinition<unknown>,
  'exerciseType' | 'recallKind' | 'roles' | 'needsListening' | 'accepts' | 'roundSize'
> & {
  plan: (words: readonly StoredWord[], others: readonly StoredWord[], context: RoundContext) => GameRound;
};

export function defineGame<Round>(definition: GameDefinition<Round>): Game {
  const { exerciseType, recallKind, roles, needsListening, accepts, roundSize, planRound, Board } = definition;
  return {
    exerciseType,
    recallKind,
    roles,
    needsListening,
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
        render: ({ onResult, ...props }) => createElement(Board, { round, onAnswer: onAnswerFor(onResult), ...props }),
      };
    },
  };
}
