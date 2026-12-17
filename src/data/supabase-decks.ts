import type { DeckTable } from './deck-repository';
import { serverColumns } from './deck-sync';
import type { DeckRow, SendDeckRows } from './deck-sync';
import type { FetchPage } from './download-cursor';
import { selectAfter } from './supabase-cursor';
import type { CursorQuery } from './supabase-cursor';

/** The part of the Supabase client that decks use. The real client fits; tests pass a fake. */
export interface DecksClient {
  from(table: DeckTable): {
    upsert(rows: DeckRow[], options: { onConflict: 'id' }): PromiseLike<{ error: { message: string } | null }>;
    select(columns: string): CursorQuery;
  };
}

/** The account is sent with each row, so Row Level Security refuses it if someone else has signed in meanwhile. */
export function sendDeckRowsToSupabase(client: DecksClient, userId: string): SendDeckRows {
  return async (table, rows) => {
    const { error } = await client.from(table).upsert(
      rows.map((row) => ({ ...row, user_id: userId })),
      { onConflict: 'id' },
    );
    if (error) throw new Error(`The server did not accept the changes to ${table}: ${error.message}`);
  };
}

export const fetchDeckRowsFromSupabase =
  (client: DecksClient, table: DeckTable): FetchPage =>
  (after, limit) =>
    selectAfter(client.from(table).select(serverColumns(table)), after, limit, table);
