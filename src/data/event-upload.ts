import type { ReviewEvent } from '@/core/learning';

import { listUnuploadedEvents, markEventsUploaded } from './review-repository';
import type { SqlDatabase } from './sql-database';

/** Events per request: small rows, so a long offline stretch goes up in a few calls without one huge body. */
export const UPLOAD_BATCH_SIZE = 200;

/** Hands a batch to the server and resolves once the server has it. Rejects when it could not. */
export type SendEvents = (events: readonly ReviewEvent[]) => Promise<void>;

/**
 * Sends everything `listPending` returns, oldest first, in batches, and records each batch once it is sent. Returns how
 * many were sent. If a request fails, the batches before it stay recorded, the rest stay waiting, and the error is
 * thrown: the next call picks up from there. A crash between sending and recording only means those rows go up again,
 * which is harmless because the server ignores an id it already has.
 */
export async function uploadInBatches<T extends { id: string }>(
  listPending: (limit: number) => Promise<T[]>,
  send: (batch: readonly T[]) => Promise<void>,
  markUploaded: (ids: readonly string[]) => Promise<void>,
  batchSize: number,
): Promise<number> {
  let sent = 0;
  for (;;) {
    const batch = await listPending(batchSize);
    if (batch.length === 0) return sent;
    await send(batch);
    await markUploaded(batch.map((row) => row.id));
    sent += batch.length;
  }
}

/** Sends every event the server has not received (`uploadInBatches`). */
export function uploadPendingEvents(
  db: SqlDatabase,
  send: SendEvents,
  now: () => Date,
  batchSize: number = UPLOAD_BATCH_SIZE,
): Promise<number> {
  return uploadInBatches(
    (limit) => listUnuploadedEvents(db, limit),
    send,
    (ids) => markEventsUploaded(db, ids, now().toISOString()),
    batchSize,
  );
}
