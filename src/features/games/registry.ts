import { chooseMeaning } from './choose-meaning/game';
import type { Game } from './game';
import { wordMatch } from './word-match/game';

/**
 * Every game a session can use, easiest first: for each queued word the session uses the first game here that serves
 * the item's role and can show the word (`pickGame`). Adding a game is a new folder and a line here.
 */
export const GAMES: readonly Game[] = [chooseMeaning, wordMatch];
