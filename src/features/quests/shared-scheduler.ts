import { createScheduler, memoizeScheduler } from '@/core/learning';
import type { Scheduler } from '@/core/learning';

// One scheduler for the whole run of the app: it remembers every card it worked out, so each session after the first
// replays only its own new answers instead of the whole history again.
let shared: Promise<Scheduler> | null = null;
export function sharedScheduler(): Promise<Scheduler> {
  shared ??= createScheduler()
    .then(memoizeScheduler)
    .catch((error: unknown) => {
      shared = null;
      throw error;
    });
  return shared;
}
