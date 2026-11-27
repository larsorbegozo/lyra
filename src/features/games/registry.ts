import { chooseMeaning } from './choose-meaning/game';
import { completeSentence } from './complete-sentence/game';
import type { Game } from './game';
import { listenChoose } from './listen-choose/game';
import { quickCheck } from './quick-check/game';
import { typeWord } from './type-word/game';
import { wordMatch } from './word-match/game';

/**
 * Every game a session can use, in order of preference: for each queued word the session uses the first game here that
 * serves the item's role and can show the word (`pickGame`). Adding a game is a new folder and a line here.
 */
export const GAMES: readonly Game[] = [quickCheck, listenChoose, typeWord, chooseMeaning, completeSentence, wordMatch];
