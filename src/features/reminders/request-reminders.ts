let current: (() => void) | null = null;

/** Set by the reminder runner while it is mounted. */
export function setReminderRequest(request: (() => void) | null): void {
  current = request;
}

/**
 * Asks for the reminders to be scheduled again, after something they depend on changed. Safe to call from anywhere, as
 * often as needed.
 */
export function requestReminders(): void {
  current?.();
}
