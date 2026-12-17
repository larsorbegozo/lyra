import { serverRow } from './server-row';
import type { SqlDatabase } from './sql-database';
import { withWriteTransaction } from './write-transaction';

// How far this phone has read each of an account's server tables (`download_cursors`), so a restore only asks for what is
// new. Rows are read in the order they reached the server (`received_at`, then `id`): the server's clock, so a row another
// phone uploaded late still comes after everything already read.

/** Rows per request while restoring. */
export const DOWNLOAD_PAGE_SIZE = 500;

/** The server tables a phone reads with a cursor. */
export type DownloadStream = 'review_events' | 'study_sessions' | 'part_unlocks' | 'decks' | 'deck_cards' | 'deck_review_events';

/** The last row read: the server's own timestamp for it, kept exactly as sent, and its id to break ties. */
export interface DownloadCursor {
  receivedAt: string;
  rowId: string;
}

/** Asks the server for the next rows of the signed-in account after the cursor, as rows not yet checked. */
export type FetchPage = (after: DownloadCursor | null, limit: number) => Promise<unknown[]>;

/** Where a row sits in the server's order. Without it the restore cannot go on, so failing here is on purpose. */
function positionOf(row: unknown): DownloadCursor {
  const { text } = serverRow(row, 'a row');
  return { receivedAt: text('received_at'), rowId: text('id') };
}

async function loadCursor(db: SqlDatabase, userId: string, stream: DownloadStream): Promise<DownloadCursor | null> {
  const row = await db.getFirstAsync<{ received_at: string; row_id: string }>(
    'SELECT received_at, row_id FROM download_cursors WHERE user_id = ? AND stream = ?',
    [userId, stream],
  );
  return row ? { receivedAt: row.received_at, rowId: row.row_id } : null;
}

async function saveCursor(
  db: SqlDatabase,
  userId: string,
  stream: DownloadStream,
  cursor: DownloadCursor,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO download_cursors (user_id, stream, received_at, row_id) VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id, stream) DO UPDATE SET received_at = excluded.received_at, row_id = excluded.row_id`,
    [userId, stream, cursor.receivedAt, cursor.rowId],
  );
}

/**
 * Reads every page after the stored cursor. `store` saves one page's rows; it runs in one transaction with moving the
 * cursor, so a page is either fully in or read again, and a crash never skips any.
 */
export async function readAfterCursor(
  db: SqlDatabase,
  userId: string,
  stream: DownloadStream,
  fetchPage: FetchPage,
  pageSize: number,
  store: (rows: unknown[]) => Promise<void>,
): Promise<void> {
  let cursor = await loadCursor(db, userId, stream);
  for (;;) {
    const rows = await fetchPage(cursor, pageSize);
    if (rows.length === 0) return;
    const last = positionOf(rows[rows.length - 1]);
    await withWriteTransaction(db, async () => {
      await store(rows);
      await saveCursor(db, userId, stream, last);
    });
    cursor = last;
    if (rows.length < pageSize) return;
  }
}
