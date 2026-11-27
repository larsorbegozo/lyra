import type { DownloadCursor } from './download-cursor';

/** The reading side of a table: filters, order and a limit, ending in the rows. */
export interface CursorQuery {
  or(filter: string): CursorQuery;
  order(column: string, options: { ascending: boolean }): CursorQuery;
  limit(count: number): PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>;
}

/**
 * The signed-in account's rows in the order they reached the server (`received_at`, then `id`), starting after the cursor.
 * Row Level Security keeps every other account's rows out, so no filter on the account is needed. `what` names the rows
 * in the error.
 */
export async function selectAfter(
  query: CursorQuery,
  after: DownloadCursor | null,
  limit: number,
  what: string,
): Promise<unknown[]> {
  let filtered = query;
  if (after) {
    const time = `"${after.receivedAt}"`;
    filtered = filtered.or(`received_at.gt.${time},and(received_at.eq.${time},id.gt.${after.rowId})`);
  }
  const { data, error } = await filtered
    .order('received_at', { ascending: true })
    .order('id', { ascending: true })
    .limit(limit);
  if (error) throw new Error(`The ${what} could not be read from the server: ${error.message}`);
  return data ?? [];
}
