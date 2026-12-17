import { parseTranslations } from './deck-repository';
import type { DeckTable } from './deck-repository';
import { DOWNLOAD_PAGE_SIZE, readAfterCursor } from './download-cursor';
import type { FetchPage } from './download-cursor';
import { UPLOAD_BATCH_SIZE } from './event-upload';
import { serverRow } from './server-row';
import type { SqlDatabase, SqlValue } from './sql-database';

// Decks and cards between this phone and the account. They are edited, unlike events: the later `updated_at` wins, row by
// row, on the phone here and on the server in its trigger.

/** A deck or card row, keyed by column: the same names on the phone and on the server. */
export type DeckRow = Record<string, SqlValue | readonly string[]>;

/** Hands rows to the server and resolves once the server has them. Rejects when it could not. */
export type SendDeckRows = (table: DeckTable, rows: readonly DeckRow[]) => Promise<void>;

const COLUMNS: Record<DeckTable, readonly string[]> = {
  decks: ['id', 'name', 'target_language', 'learner_language', 'new_per_day', 'created_at', 'updated_at', 'deleted_at'],
  deck_cards: ['id', 'deck_id', 'term', 'translations', 'hint', 'example', 'example_translation', 'image_id', 'created_at', 'updated_at', 'deleted_at'],
};

export const serverColumns = (table: DeckTable): string => [...COLUMNS[table], 'received_at'].join(', ');

async function upload(db: SqlDatabase, table: DeckTable, send: SendDeckRows): Promise<void> {
  for (;;) {
    const rows = await db.getAllAsync<Record<string, SqlValue>>(
      `SELECT ${COLUMNS[table].join(', ')} FROM ${table} WHERE dirty = 1 ORDER BY id LIMIT ?`,
      [UPLOAD_BATCH_SIZE],
    );
    if (rows.length === 0) return;
    await send(
      table,
      rows.map((row) => (table === 'deck_cards' ? { ...row, translations: parseTranslations(row.translations) } : row)),
    );
    let settled = 0;
    for (const row of rows) {
      // Only the version that was sent is clean: a row edited while it travelled goes again on the next pass.
      const clean = await db.getFirstAsync(`UPDATE ${table} SET dirty = 0 WHERE id = ? AND updated_at = ? RETURNING id`, [
        row.id ?? null,
        row.updated_at ?? null,
      ]);
      if (clean !== null) settled += 1;
    }
    if (settled === 0 || rows.length < UPLOAD_BATCH_SIZE) return;
  }
}

/** Checks a row from the server before it is trusted, and shapes it as the phone stores it. Throws when anything is off. */
export function parseServerDeckRow(table: DeckTable, row: unknown): SqlValue[] {
  const { field, text, whole, timestamp } = serverRow(row, `a row of ${table}`);
  const optionalText = (name: string) => (field(name) === null ? null : text(name));
  const common = [timestamp('created_at'), timestamp('updated_at'), field('deleted_at') === null ? null : timestamp('deleted_at')];
  return table === 'decks'
    ? [text('id'), text('name'), text('target_language'), text('learner_language'), whole('new_per_day', 0), ...common]
    : [
        text('id'),
        text('deck_id'),
        text('term'),
        JSON.stringify(parseTranslations(field('translations'))),
        optionalText('hint'),
        optionalText('example'),
        optionalText('example_translation'),
        optionalText('image_id'),
        ...common,
      ];
}

async function restore(db: SqlDatabase, userId: string, table: DeckTable, fetchPage: FetchPage, pageSize: number): Promise<void> {
  const columns = COLUMNS[table];
  const updates = columns.filter((column) => column !== 'id').map((column) => `${column} = excluded.${column}`);
  // A card whose deck is not on the phone has nowhere to go (the deck was left out, or is gone for good).
  const guard = table === 'deck_cards' ? 'EXISTS (SELECT 1 FROM decks WHERE id = ?)' : 'true';
  await readAfterCursor(db, userId, table, fetchPage, pageSize, async (rows) => {
    for (const row of rows) {
      let values: SqlValue[];
      try {
        values = parseServerDeckRow(table, row);
      } catch (error) {
        console.warn(`A row of ${table} from the server was left out.`, error);
        continue;
      }
      await db.runAsync(
        `INSERT INTO ${table} (${columns.join(', ')}, dirty)
         SELECT ${columns.map(() => '?').join(', ')}, 0 WHERE ${guard}
         ON CONFLICT (id) DO UPDATE SET ${updates.join(', ')}, dirty = 0 WHERE excluded.updated_at > ${table}.updated_at`,
        table === 'deck_cards' ? [...values, values[1] ?? null] : values,
      );
    }
  });
}

/** Reads what the account has that is newer, then sends what this phone changed. Decks before cards, both ways. */
export async function syncDecks(
  db: SqlDatabase,
  userId: string,
  fetchPage: (table: DeckTable) => FetchPage,
  send: SendDeckRows,
  pageSize: number = DOWNLOAD_PAGE_SIZE,
): Promise<void> {
  await restore(db, userId, 'decks', fetchPage('decks'), pageSize);
  await restore(db, userId, 'deck_cards', fetchPage('deck_cards'), pageSize);
  await upload(db, 'decks', send);
  await upload(db, 'deck_cards', send);
}
