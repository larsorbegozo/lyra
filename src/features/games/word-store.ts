import { createScheduler, wordState } from '@/core/learning';
import type { CardState, ReviewEvent, Scheduler, WordState } from '@/core/learning';
import { loadDeckCardState, saveDeckAnswer } from '@/data/deck-events';
import { loadDeck } from '@/data/deck-repository';
import { loadDeckStudy } from '@/data/deck-study';
import type { DeckStudy } from '@/data/deck-study';
import {
  loadCard,
  loadWordPackInfo,
  loadWordProgress,
  saveAnswer,
  saveUnratedAnswer,
} from '@/data/review-repository';
import type { WordPackInfo, WordProgress } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { getWords, listAllWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';

import { distractorPool } from './choice/choice';
import { LISTENING_EXERCISES } from './registry';
import { loadWordStates } from './word-states';

/** Pack words outside the session that games can use as distractors or unrated fillers. */
const OTHERS_PER_KIND = 40;

/** The words of one session, as a round needs them. */
export interface SessionWords {
  words: Map<string, StoredWord>;
  /** The progress of the session words when the session began. A word never rated has no entry. */
  progress: Map<string, WordProgress>;
  allWords: StoredWord[];
  /** What games can use as distractors or unrated fillers. */
  others: StoredWord[];
}

/**
 * Where a session's words, their cards and their answers live: the installed packs, or one of the learner's own decks.
 * The runner and the session screen go through it, so neither knows which of the two it is studying.
 */
export interface WordStore {
  load(ids: readonly string[]): Promise<SessionWords>;
  /** The state of every word here right now, which the results compare before and after a session. */
  states(now: Date): Promise<ReadonlyMap<string, WordState>>;
  /** The languages and pack version an answer about this word is stamped with. */
  packInfo(wordId: string): Promise<WordPackInfo>;
  card(scheduler: Scheduler, wordId: string): Promise<CardState | null>;
  /** Stores an answer. `card` is the word's card after it, or null for an unrated one, which changes none. */
  save(event: ReviewEvent, card: CardState | null): Promise<void>;
}

function packStore(db: SqlDatabase): WordStore {
  return {
    async load(ids) {
      const [words, progress, allWords] = await Promise.all([
        getWords(db, ids),
        loadWordProgress(db, ids, LISTENING_EXERCISES),
        listAllWords(db),
      ]);
      return { words, progress, allWords, others: distractorPool(allWords, new Set(ids), OTHERS_PER_KIND) };
    },
    states: (now) => loadWordStates(db, now),
    packInfo: (wordId) => loadWordPackInfo(db, wordId),
    card: (_scheduler, wordId) => loadCard(db, wordId),
    save: (event, card) => (card === null ? saveUnratedAnswer(db, event) : saveAnswer(db, event, card)),
  };
}

/** A deck that must exist: a session is only opened from its screen. */
export async function requireDeckStudy(db: SqlDatabase, scheduler: Scheduler, deckId: string): Promise<DeckStudy> {
  const study = await loadDeckStudy(db, scheduler, deckId);
  if (study === null) throw new Error(`Deck "${deckId}" does not exist.`);
  return study;
}

function progressOf({ events, cards }: DeckStudy): Map<string, WordProgress> {
  const progress = new Map<string, WordProgress>();
  // Oldest first, so the last rated answer to each card is the one that stays.
  for (const { wordId, rating, exerciseType, correct, hintsUsed } of events) {
    const card = cards.get(wordId);
    if (rating === null || card === undefined) continue;
    progress.set(wordId, { graduated: card.phase === 'review', lastAnswer: { exerciseType, correct, hintsUsed }, lastHeard: null });
  }
  return progress;
}

function deckStore(db: SqlDatabase, deckId: string): WordStore {
  const read = async () => requireDeckStudy(db, await createScheduler(), deckId);
  return {
    async load() {
      const study = await read();
      const words = new Map(study.words.map((word) => [word.id, word]));
      // A deck is its own pool: the round leaves out the words it is asking.
      return { words, progress: progressOf(study), allWords: study.words, others: study.words };
    },
    async states() {
      const { words, cards } = await read();
      return new Map(words.map(({ id }) => [id, wordState(cards.get(id) ?? null)]));
    },
    async packInfo() {
      // Asked on every answer, so it reads only the deck's row: no cards, no replay.
      const deck = await loadDeck(db, deckId);
      if (deck === null) throw new Error(`Deck "${deckId}" does not exist.`);
      return { targetLanguage: deck.targetLanguage, learnerLanguage: deck.learnerLanguage, packVersion: 1 };
    },
    card: (scheduler, cardId) => loadDeckCardState(db, scheduler, cardId),
    save: (event) => saveDeckAnswer(db, event),
  };
}

export const wordStoreOf = (db: SqlDatabase, deckId: string | undefined): WordStore =>
  deckId === undefined ? packStore(db) : deckStore(db, deckId);
