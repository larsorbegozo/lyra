import type { SessionItem, SessionState } from '@/core/session';
import type { WordProgress } from '@/data/review-repository';
import type { StoredWord } from '@/data/word-repository';

import type { Game, GameRound, ItemRole, RoundContext } from './game';

export interface PlanContext extends RoundContext {
  /** The progress of the session words when the session began. A word never answered has no entry. */
  progress: ReadonlyMap<string, WordProgress>;
  /**
   * Ask a new word before teaching it (a learner who knows some): it gets its GameCard only if it is answered wrong.
   * This changes what is shown, never how an answer is rated or stored.
   */
  askFirst?: boolean;
}

export interface PlannedRound {
  /** New words to introduce on a GameCard before the round (design/DESIGN.md §14), in order. */
  intro: StoredWord[];
  round: GameRound;
}

const NEVER_ANSWERED: WordProgress = { graduated: false, lastAnswer: null };

const roleOf = (item: SessionItem): ItemRole => (item.retry ? 'retry' : item.kind);

/**
 * The game for one queued word: the first in `games` that is used for the item's role and can show the word. The
 * order of `games` is the order of preference.
 */
export function pickGame(
  games: readonly Game[],
  item: SessionItem,
  word: StoredWord,
  progress: WordProgress = NEVER_ANSWERED,
): Game {
  const role = roleOf(item);
  const game = games.find((candidate) => candidate.roles.includes(role) && candidate.accepts(word, progress));
  if (!game) throw new Error(`No game can show "${word.id}" as a ${role} item.`);
  return game;
}

/**
 * The next round from the head of the session queue. The head item picks the game; the round then takes the following
 * items that would get the same game, as many as the game says fit. New words in it not yet introduced get an intro
 * card first, unless they are asked first; a new word missed that way gets its card before the next round. `others`
 * are pack words outside the session, which games may use as distractors or unrated fillers.
 */
export function planRound(
  games: readonly Game[],
  session: SessionState,
  words: ReadonlyMap<string, StoredWord>,
  others: readonly StoredWord[],
  introduced: ReadonlySet<string>,
  context: PlanContext,
): PlannedRound {
  const lookup = (wordId: string) => {
    const word = words.get(wordId);
    if (!word) throw new Error(`Word "${wordId}" was not loaded for this session.`);
    return word;
  };
  const gameFor = (item: SessionItem) => pickGame(games, item, lookup(item.wordId), context.progress.get(item.wordId));
  const [head] = session.queue;
  if (head === undefined) throw new Error('The session has nothing left to plan.');
  const game = gameFor(head);

  const run: SessionItem[] = [];
  for (const item of session.queue) {
    if (gameFor(item) !== game) break;
    run.push(item);
  }
  const fits = game.roundSize(
    run.map((item) => lookup(item.wordId)),
    context,
  );
  const size = Math.max(1, Math.min(run.length, fits));
  const items = run.slice(0, size);

  const inRound = new Set(items.map((item) => item.wordId));
  // Normally a new word is taught before its first round. Asked first, it is taught only once it is waiting for a
  // second chance, wherever that is in the queue.
  const teachable = context.askFirst
    ? session.queue.filter((item) => item.retry)
    : items.filter((item) => !item.retry);
  const intro = teachable.filter((item) => item.kind === 'new' && !introduced.has(item.wordId));
  return {
    intro: intro.map((item) => lookup(item.wordId)),
    round: game.plan(
      items.map((item) => lookup(item.wordId)),
      others.filter((word) => !inRound.has(word.id)),
      context,
    ),
  };
}
