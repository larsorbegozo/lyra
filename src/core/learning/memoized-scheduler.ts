import type { Scheduler } from './scheduler';
import type { CardState } from './types';

/** How many results are kept before they are all dropped: far more than a learner's answers in a year. */
const KEEP = 60_000;

/**
 * A scheduler that remembers what it worked out. Asked again for the same card and the same answer, it gives back the
 * very card it gave before, so replaying a history that was already replayed costs a lookup per answer, and every card
 * it hands out is one that a later replay finds again. Same results as the scheduler it wraps (it never fuzzes), just
 * not worked out twice. A card from anywhere else is worked out as usual.
 */
export function memoizeScheduler(scheduler: Scheduler): Scheduler {
  const newCards = new Map<string, CardState>();
  const reviews = new Map<CardState, Map<string, CardState>>();
  let kept = 0;

  const keep = () => {
    kept += 1;
    if (kept <= KEEP) return;
    newCards.clear();
    reviews.clear();
    kept = 1;
  };

  return {
    newCard(wordId, now) {
      const key = `${wordId}|${now.getTime()}`;
      const known = newCards.get(key);
      if (known !== undefined) return known;
      const card = scheduler.newCard(wordId, now);
      newCards.set(key, card);
      keep();
      return card;
    },
    review(card, rating, at) {
      const key = `${rating}|${at.getTime()}`;
      const after = reviews.get(card) ?? new Map<string, CardState>();
      const known = after.get(key);
      if (known !== undefined) return known;
      const next = scheduler.review(card, rating, at);
      after.set(key, next);
      reviews.set(card, after);
      keep();
      return next;
    },
    retrievability: (card, at) => scheduler.retrievability(card, at),
  };
}
