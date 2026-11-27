import { createRequestSlot } from '@/core/background/background-task';

const slot = createRequestSlot();

/** Set by the sync runner while someone is signed in, and cleared when they sign out. */
export const setSyncRequest = slot.set;

/** Asks for a sync pass now. Does nothing when nobody is signed in. Safe to call from anywhere, as often as needed. */
export const requestSync = slot.request;
