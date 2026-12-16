import { useSyncExternalStore } from 'react';

let blocked: string | null = null;
const listeners = new Set<() => void>();

/**
 * Said by the sync runner: the account that found another account's progress on this phone, or null. It names the account
 * because a pass can end after its account signed out, and what it found says nothing about the next one.
 */
export function setOtherAccountFound(userId: string | null): void {
  blocked = userId;
  for (const listener of [...listeners]) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useOtherAccountFound = () => useSyncExternalStore(subscribe, () => blocked);
