import { createRequestSlot } from '@/core/background/background-task';

const slot = createRequestSlot();

/** Set by the reminder runner while it is mounted. */
export const setReminderRequest = slot.set;

/** Asks for the reminders to be scheduled again, after something they depend on changed. */
export const requestReminders = slot.request;
