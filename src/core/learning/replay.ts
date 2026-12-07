import { compareText } from '../text/compare';

import type { Scheduler } from './scheduler';
import { isRated } from './rating-policy';
import type { CardState, ReviewEvent } from './types';

/** Events apply oldest first. Ties on time fall back to the id (UUIDv7, creation order), so every device agrees. */
export function compareEvents(a: ReviewEvent, b: ReviewEvent): number {
  const byTime = Date.parse(a.answeredAt) - Date.parse(b.answeredAt);
  return byTime !== 0 ? byTime : compareText(a.id, b.id);
}

/**
 * Rebuilds every card from events alone, using each event's stored rating (never the current rating policy), so a
 * policy change cannot rewrite history. An event with no rating (a placement answer) is skipped: it creates and changes
 * no card. Input order does not matter. Pass `from` to continue from known card states.
 */
export function replayEvents(
  scheduler: Scheduler,
  events: readonly ReviewEvent[],
  from: ReadonlyMap<string, CardState> = new Map(),
): Map<string, CardState> {
  const cards = new Map(from);
  for (const event of events.filter(isRated).sort(compareEvents)) {
    const at = new Date(event.answeredAt);
    const card = cards.get(event.wordId) ?? scheduler.newCard(event.wordId, at);
    cards.set(event.wordId, scheduler.review(card, event.rating, at));
  }
  return cards;
}
