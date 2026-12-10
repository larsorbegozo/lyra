import type { SessionItem, SessionState } from '@/core/session';
import type { WordProgress } from '@/data/review-repository';
import type { StoredWord } from '@/data/word-repository';

import type { Game, GameRound, ItemRole, RoundContext } from './game';

export interface PlanContext extends RoundContext {
  /** The progress of the session words when the session began. A word never answered has no entry. */
  progress: ReadonlyMap<string, WordProgress>;
}

export interface PlannedRound {
  /** New words to introduce on a GameCard before the round (design/DESIGN.md §14), in order. */
  intro: StoredWord[];
  round: GameRound;
}

const NEVER_ANSWERED: WordProgress = { graduated: false, lastAnswer: null, lastHeard: null };

const NEW_ROLES = { 1: 'new-recognize', 2: 'new-context', 3: 'new-produce' } as const;

const roleOf = (item: SessionItem): ItemRole =>
  item.retry ? 'retry' : item.kind === 'new' ? NEW_ROLES[item.round ?? 1] : item.kind;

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
 * card first. A check is asked first: only once it was missed does its word get a card, before the next round. `others`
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
  // A new word is taught before its first round. A missed check is taught while it waits for its second chance,
  // wherever that is in the queue.
  const teachable = [
    ...session.queue.filter((item) => item.kind === 'check' && item.retry),
    ...items.filter((item) => item.kind === 'new' && !item.retry),
  ];
  const intro = teachable.filter((item) => !introduced.has(item.wordId));
  return {
    intro: intro.map((item) => lookup(item.wordId)),
    round: game.plan(
      items.map((item) => lookup(item.wordId)),
      others.filter((word) => !inRound.has(word.id)),
      context,
    ),
  };
}
