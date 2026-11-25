import type { ReviewEvent } from '@/core/learning';

import { listUnuploadedEvents, markEventsUploaded } from './review-repository';
import type { SqlDatabase } from './sql-database';

/** Events per request: small rows, so a long offline stretch goes up in a few calls without one huge body. */
export const UPLOAD_BATCH_SIZE = 200;

/** Hands a batch to the server and resolves once the server has it. Rejects when it could not. */
export type SendEvents = (events: readonly ReviewEvent[]) => Promise<void>;

/**
 * Sends every event the server has not received, oldest first, in batches, and records each batch once it is sent.
 * Returns how many were sent. If a request fails, the batches before it stay recorded, the rest stay waiting, and the
 * error is thrown: the next call picks up from there. A crash between sending and recording only means those events
 * go up again, which is harmless because the server ignores an event id it already has.
 */
export async function uploadPendingEvents(
  db: SqlDatabase,
  send: SendEvents,
  now: () => Date,
  batchSize: number = UPLOAD_BATCH_SIZE,
): Promise<number> {
  let sent = 0;
  for (;;) {
    const batch = await listUnuploadedEvents(db, batchSize);
    if (batch.length === 0) return sent;
    await send(batch);
    await markEventsUploaded(
      db,
      batch.map((event) => event.id),
      now().toISOString(),
    );
    sent += batch.length;
  }
}
