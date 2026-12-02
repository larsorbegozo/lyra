import { createRequestSlot } from '@/core/background/background-task';

const slot = createRequestSlot();

/** Set by the sync runner while someone is signed in, and cleared when they sign out. */
export const setSyncRequest = slot.set;

const finished = new Set<() => void>();

/**
 * Calls `listener` each time a sync pass ends, whether it carried everything or stopped partway: what it restored (a new
 * phone's answers, profile or opened parts) is on the phone either way. Returns the way to stop listening.
 */
export function onSyncFinished(listener: () => void): () => void {
  finished.add(listener);
  return () => void finished.delete(listener);
}

/** Said by the sync runner when a pass ends. */
export function notifySyncFinished(): void {
  for (const listener of [...finished]) listener();
}

/** Asks for a sync pass now. Does nothing when nobody is signed in. Safe to call from anywhere, as often as needed. */
export const requestSync = slot.request;
