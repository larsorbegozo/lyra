import { useSyncExternalStore } from 'react';

let blocked = false;
const listeners = new Set<() => void>();

/** Said by the sync runner: whether the signed-in account found another account's progress on this phone. */
export function setOtherAccountFound(found: boolean): void {
  blocked = found;
  for (const listener of [...listeners]) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useOtherAccountFound = () => useSyncExternalStore(subscribe, () => blocked);
