import type { SessionItem, SessionState } from '@/core/session';
import type { StoredWord } from '@/data/word-repository';

import type { Game, GameRound, ItemRole, RoundContext } from './game';

export interface PlannedRound {
  /** New words to introduce on a GameCard before the round (design/DESIGN.md §14), in order. */
  intro: StoredWord[];
  round: GameRound;
}

const roleOf = (item: SessionItem): ItemRole => (item.retry ? 'retry' : item.kind);

/**
 * The game for one queued word: the first in `games` that is used for the item's role and can show the word. The
 * order of `games` is the order of preference, so the registry lists easier games first.
 */
export function pickGame(games: readonly Game[], item: SessionItem, word: StoredWord): Game {
  const role = roleOf(item);
  const game = games.find((candidate) => candidate.roles.includes(role) && candidate.accepts(word));
  if (!game) throw new Error(`No game can show "${word.id}" as a ${role} item.`);
  return game;
}

/**
 * The next round from the head of the session queue. The head item picks the game; the round then takes the following
 * items that would get the same game, as many as the game says fit. New words in it not yet introduced get an intro
 * card first. `others` are pack words outside the session, which games may use as distractors or unrated fillers.
 */
export function planRound(
  games: readonly Game[],
  session: SessionState,
  words: ReadonlyMap<string, StoredWord>,
  others: readonly StoredWord[],
  introduced: ReadonlySet<string>,
  context: RoundContext,
): PlannedRound {
  const lookup = (wordId: string) => {
    const word = words.get(wordId);
    if (!word) throw new Error(`Word "${wordId}" was not loaded for this session.`);
    return word;
  };
  const [head] = session.queue;
  if (head === undefined) throw new Error('The session has nothing left to plan.');
  const game = pickGame(games, head, lookup(head.wordId));

  const run: SessionItem[] = [];
  for (const item of session.queue) {
    if (pickGame(games, item, lookup(item.wordId)) !== game) break;
    run.push(item);
  }
  const fits = game.roundSize(
    run.map((item) => lookup(item.wordId)),
    context,
  );
  const size = Math.max(1, Math.min(run.length, fits));
  const items = run.slice(0, size);

  const inRound = new Set(items.map((item) => item.wordId));
  return {
    intro: items
      .filter((item) => item.kind === 'new' && !item.retry && !introduced.has(item.wordId))
      .map((item) => lookup(item.wordId)),
    round: game.plan(
      items.map((item) => lookup(item.wordId)),
      others.filter((word) => !inRound.has(word.id)),
      context,
    ),
  };
}
