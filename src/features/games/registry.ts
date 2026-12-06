import { buildSentence } from './build-sentence/game';
import { chooseMeaning } from './choose-meaning/game';
import { completeSentence } from './complete-sentence/game';
import { definitionChoose } from './definition-choose/game';
import type { Game } from './game';
import { listenChoose } from './listen-choose/game';
import { listenType } from './listen-type/game';
import { quickCheck } from './quick-check/game';
import { typeWord } from './type-word/game';
import { wordMatch } from './word-match/game';

/**
 * Every game a session can use, in order of preference: for each queued word the session uses the first game here that
 * serves the item's role and can show the word (`pickGame`). Adding a game is a new folder and a line here.
 */
export const GAMES: readonly Game[] = [
  quickCheck,
  listenType,
  listenChoose,
  typeWord,
  chooseMeaning,
  definitionChoose,
  buildSentence,
  completeSentence,
  wordMatch,
];

/** The exercise types of the games that need listening, for the words' progress (`loadWordProgress`). */
export const LISTENING_EXERCISES: readonly string[] = GAMES.filter((game) => game.needsListening).map(
  (game) => game.exerciseType,
);
