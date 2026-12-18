import { isDue, replayEvents } from '@/core/learning';
import type { CardState, ReviewEvent, Scheduler } from '@/core/learning';
import type { SessionCandidates } from '@/core/session';
import { localDateOf } from '@/core/time/local-date';
import { compareText } from '@/core/text/compare';

import { listDeckEvents } from './deck-events';
import { listCards, loadDeck } from './deck-repository';
import type { SqlDatabase } from './sql-database';
import type { StoredWord } from './word-repository';

/** The fewest cards a deck can be studied with: the choice games need other cards to offer. */
export const MIN_CARDS_TO_STUDY = 4;

export interface DeckStudy {
  name: string;
  targetLanguage: string;
  learnerLanguage: string;
  /** The deck's cards as the games take them: a card has the shape of a pack word, with the deck as its pack. */
  words: StoredWord[];
  /** Every answer to its cards, oldest first, deleted cards included. */
  events: ReviewEvent[];
  cards: Map<string, CardState>;
  newPerDay: number;
}

/** Everything a deck's study session and its screen need, or null when there is no such deck. */
export async function loadDeckStudy(db: SqlDatabase, scheduler: Scheduler, deckId: string): Promise<DeckStudy | null> {
  const [deck, cards, events] = await Promise.all([loadDeck(db, deckId), listCards(db, deckId), listDeckEvents(db, deckId)]);
  if (deck === null) return null;
  return {
    name: deck.name,
    targetLanguage: deck.targetLanguage,
    learnerLanguage: deck.learnerLanguage,
    newPerDay: deck.newPerDay,
    events,
    cards: replayEvents(scheduler, events),
    words: cards.map((card) => ({
      id: card.id,
      term: card.term,
      translations: card.translations,
      partOfSpeech: null,
      citationForm: null,
      hint: card.hint,
      definition: null,
      example: card.example,
      exampleTranslation: card.exampleTranslation,
      exampleOrder: null,
      audio: null,
      exampleAudio: null,
      exampleSlowAudio: null,
      soundsLike: [],
      packId: deckId,
      chapterId: null,
      imageId: card.imageId,
    })),
  };
}

/**
 * What a session of this deck can draw from (docs/ARCHITECTURE.md, Mis mazos): the cards due by `now`, most overdue first,
 * then new ones in the deck's order. A card met before but never rated (its session was left) is still new and does not
 * count again towards the day's new cards; the rest of the day's allowance is what `newPerDay` leaves after the cards
 * first answered today.
 */
export function deckCandidates({ words, events, cards, newPerDay }: DeckStudy, now: Date): SessionCandidates {
  const firstDate = new Map<string, string>();
  for (const { wordId, localDate } of events) if (!firstDate.has(wordId)) firstDate.set(wordId, localDate);
  const today = localDateOf(now);
  const metToday = [...firstDate.values()].filter((date) => date === today).length;

  const due = words
    .flatMap(({ id }) => {
      const card = cards.get(id);
      return card !== undefined && isDue(card, now) ? [card] : [];
    })
    .sort((a, b) => compareText(a.dueAt, b.dueAt));
  const unrated = words.filter(({ id }) => !cards.has(id));
  const fresh = unrated.filter(({ id }) => !firstDate.has(id)).slice(0, Math.max(0, newPerDay - metToday));
  const started = unrated.filter(({ id }) => firstDate.has(id));
  return {
    dueWordIds: due.map((card) => card.wordId),
    nextDayWordIds: [],
    checkWordIds: [],
    newWords: [...started, ...fresh].map(({ id }) => ({ wordId: id, groupId: null })),
  };
}
