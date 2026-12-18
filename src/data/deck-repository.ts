import { newId } from './new-id';
import type { SqlDatabase } from './sql-database';

// The learner's own decks and cards (docs/ARCHITECTURE.md, Mis mazos). Every change marks its row `dirty`, which is what
// sync sends. Nothing here deletes a row: deleting is `deleted_at`, and the trash shows it for `TRASH_DAYS`.

export const TRASH_DAYS = 30;
export const MAX_CARDS_PER_DECK = 2000;
export const MAX_NAME_LENGTH = 80;
export const MAX_TEXT_LENGTH = 500;
export const DEFAULT_NEW_PER_DAY = 10;
export const MAX_NEW_PER_DAY = 999;

export interface DeckFields {
  name: string;
  targetLanguage: string;
  learnerLanguage: string;
  newPerDay: number;
}

export interface Deck extends DeckFields {
  id: string;
  cards: number;
}

export interface CardFields {
  term: string;
  translations: readonly string[];
  hint: string | null;
  example: string | null;
  exampleTranslation: string | null;
  /** The picture it shows (`deck_images`), if it has one. */
  imageId: string | null;
}

export interface Card extends CardFields {
  id: string;
  deckId: string;
}

const DECK_COLUMNS = `d.id, d.name, d.target_language AS targetLanguage, d.learner_language AS learnerLanguage,
  d.new_per_day AS newPerDay,
  (SELECT COUNT(*) FROM deck_cards c WHERE c.deck_id = d.id AND c.deleted_at IS NULL) AS cards`;

export const listDecks = (db: SqlDatabase): Promise<Deck[]> =>
  db.getAllAsync<Deck>(`SELECT ${DECK_COLUMNS} FROM decks d WHERE d.deleted_at IS NULL ORDER BY d.id`, []);

export const loadDeck = (db: SqlDatabase, id: string): Promise<Deck | null> =>
  db.getFirstAsync<Deck>(`SELECT ${DECK_COLUMNS} FROM decks d WHERE d.id = ? AND d.deleted_at IS NULL`, [id]);

interface CardRow extends Omit<Card, 'translations'> {
  translations: string;
}

const CARD_COLUMNS = `id, deck_id AS deckId, term, translations, hint, example, example_translation AS exampleTranslation, image_id AS imageId`;

const toCard = (row: CardRow): Card => ({ ...row, translations: parseTranslations(row.translations) });

/** The stored list of a card's translations. Throws on anything that is not a list of texts with at least one. */
export function parseTranslations(stored: unknown): string[] {
  const value: unknown = typeof stored === 'string' ? JSON.parse(stored) : stored;
  if (!Array.isArray(value) || value.length === 0 || !value.every((t): t is string => typeof t === 'string' && t !== ''))
    throw new Error('A card needs a list of translations.');
  return value;
}

/** A deck's cards in the order they were made (their ids are UUIDv7). */
export async function listCards(db: SqlDatabase, deckId: string): Promise<Card[]> {
  const rows = await db.getAllAsync<CardRow>(
    `SELECT ${CARD_COLUMNS} FROM deck_cards WHERE deck_id = ? AND deleted_at IS NULL ORDER BY id`,
    [deckId],
  );
  return rows.map(toCard);
}

export async function loadCard(db: SqlDatabase, id: string): Promise<Card | null> {
  const row = await db.getFirstAsync<CardRow>(
    `SELECT ${CARD_COLUMNS} FROM deck_cards WHERE id = ? AND deleted_at IS NULL`,
    [id],
  );
  return row === null ? null : toCard(row);
}

export async function createDeck(db: SqlDatabase, deck: DeckFields, now: Date): Promise<string> {
  const id = await newId(db, now);
  const at = now.toISOString();
  await db.runAsync(
    `INSERT INTO decks (id, name, target_language, learner_language, new_per_day, created_at, updated_at, dirty)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
    [id, deck.name, deck.targetLanguage, deck.learnerLanguage, deck.newPerDay, at, at],
  );
  return id;
}

/** A deck's languages are chosen when it is made and never change. */
export async function updateDeck(
  db: SqlDatabase,
  id: string,
  deck: Pick<DeckFields, 'name' | 'newPerDay'>,
  now: Date,
): Promise<void> {
  await db.runAsync('UPDATE decks SET name = ?, new_per_day = ?, updated_at = ?, dirty = 1 WHERE id = ?', [
    deck.name,
    deck.newPerDay,
    now.toISOString(),
    id,
  ]);
}

const cardValues = (card: CardFields) => [
  card.term,
  JSON.stringify(card.translations),
  card.hint,
  card.example,
  card.exampleTranslation,
  card.imageId,
];

/** Adds a card. False, and nothing stored, when the deck is full. */
export async function createCard(db: SqlDatabase, deckId: string, card: CardFields, now: Date): Promise<boolean> {
  const at = now.toISOString();
  const added = await db.getFirstAsync(
    `INSERT INTO deck_cards (id, deck_id, term, translations, hint, example, example_translation, image_id, created_at, updated_at, dirty)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1
     WHERE (SELECT COUNT(*) FROM deck_cards WHERE deck_id = ? AND deleted_at IS NULL) < ?
     RETURNING id`,
    [await newId(db, now), deckId, ...cardValues(card), at, at, deckId, MAX_CARDS_PER_DECK],
  );
  return added !== null;
}

export async function updateCard(db: SqlDatabase, id: string, card: CardFields, now: Date): Promise<void> {
  await db.runAsync(
    `UPDATE deck_cards SET term = ?, translations = ?, hint = ?, example = ?, example_translation = ?, image_id = ?, updated_at = ?, dirty = 1
     WHERE id = ?`,
    [...cardValues(card), now.toISOString(), id],
  );
}

export type DeckTable = 'decks' | 'deck_cards';

/** Sends a deck or a card to the trash, or takes it back out. */
export async function setDeleted(db: SqlDatabase, table: DeckTable, id: string, deleted: boolean, now: Date): Promise<void> {
  const at = now.toISOString();
  await db.runAsync(`UPDATE ${table} SET deleted_at = ?, updated_at = ?, dirty = 1 WHERE id = ?`, [deleted ? at : null, at, id]);
}

export interface TrashItem {
  table: DeckTable;
  id: string;
  /** A deck's name or a card's term. */
  name: string;
}

/** What can still be restored, the latest deleted first. A card of a deck that is itself in the trash comes back with it. */
export function listTrash(db: SqlDatabase, now: Date): Promise<TrashItem[]> {
  const since = new Date(now.getTime() - TRASH_DAYS * 86_400_000).toISOString();
  return db.getAllAsync<TrashItem>(
    `SELECT 'decks' AS "table", id, name, deleted_at FROM decks WHERE deleted_at > ?
     UNION ALL
     SELECT 'deck_cards', c.id, c.term, c.deleted_at FROM deck_cards c JOIN decks d ON d.id = c.deck_id
       WHERE c.deleted_at > ? AND d.deleted_at IS NULL
     ORDER BY deleted_at DESC`,
    [since, since],
  );
}
