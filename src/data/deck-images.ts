import { TRASH_DAYS } from './deck-repository';
import { newId } from './new-id';
import type { SqlDatabase } from './sql-database';

// The pictures on the learner's cards (docs/ARCHITECTURE.md, Mis mazos): small JPEGs kept as base64 in `deck_images`. A
// picture never changes: another one for the same card is a new id, so the card's row, which says which one it shows, is
// all that sync has to settle.

/** Stores a picture and returns the id a card points at. */
export async function saveDeckImage(db: SqlDatabase, jpeg: string, now: Date): Promise<string> {
  const id = await newId(db, now);
  await db.runAsync('INSERT INTO deck_images (id, data) VALUES (?, ?)', [id, jpeg]);
  return id;
}

/** The one place a stored picture becomes something an image view can show. Null when it is not on this phone (yet). */
export async function deckImageUri(db: SqlDatabase, id: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM deck_images WHERE id = ?', [id]);
  return row === null ? null : `data:image/jpeg;base64,${row.data}`;
}

/** The account's pictures on the server. Every call rejects when the server could not be reached. */
export interface DeckImageStore {
  upload(id: string, jpeg: string): Promise<void>;
  /** Null when the server has no such picture. */
  download(id: string): Promise<string | null>;
  list(): Promise<{ id: string; createdAt: string }[]>;
  remove(ids: readonly string[]): Promise<void>;
}

const DAY_MS = 86_400_000;

/**
 * Makes this phone and the account hold the same pictures. Run it after the cards have synced: it sends the pictures of
 * cards the server already has, brings the ones this phone's cards show and it lacks, and removes from the server the ones
 * no card shows any more (replaced, or on a card whose time in the trash is over). A picture less than a day old is never
 * removed: its card may still be on its way from another phone.
 */
export async function syncDeckImages(db: SqlDatabase, store: DeckImageStore, now: Date): Promise<void> {
  const ids = async (sql: string, params: string[] = []) =>
    (await db.getAllAsync<{ id: string }>(sql, params)).map((row) => row.id);

  const unsent = await ids(
    `SELECT id FROM deck_images WHERE uploaded_at IS NULL
     AND id IN (SELECT image_id FROM deck_cards WHERE dirty = 0 AND deleted_at IS NULL)`,
  );
  // One at a time: each is read into memory to be sent.
  for (const id of unsent) {
    const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM deck_images WHERE id = ?', [id]);
    if (row === null) continue;
    await store.upload(id, row.data);
    await db.runAsync('UPDATE deck_images SET uploaded_at = ? WHERE id = ?', [now.toISOString(), id]);
  }

  const missing = await ids(
    `SELECT DISTINCT image_id AS id FROM deck_cards
     WHERE image_id IS NOT NULL AND deleted_at IS NULL AND image_id NOT IN (SELECT id FROM deck_images)`,
  );
  for (const id of missing) {
    const jpeg = await store.download(id);
    if (jpeg === null) continue;
    await db.runAsync('INSERT OR IGNORE INTO deck_images (id, data, uploaded_at) VALUES (?, ?, ?)', [id, jpeg, now.toISOString()]);
  }

  const shown = new Set(
    await ids(
      // A deck in the trash takes its cards' pictures with it: deleting it does not mark its cards.
      `SELECT c.image_id AS id FROM deck_cards c JOIN decks d ON d.id = c.deck_id
       WHERE c.image_id IS NOT NULL AND COALESCE(c.deleted_at > ?1, 1) AND COALESCE(d.deleted_at > ?1, 1)`,
      [new Date(now.getTime() - TRASH_DAYS * DAY_MS).toISOString()],
    ),
  );
  const unused = (await store.list())
    .filter(({ id, createdAt }) => !shown.has(id) && Date.parse(createdAt) < now.getTime() - DAY_MS)
    .map(({ id }) => id);
  if (unused.length > 0) await store.remove(unused);
}
