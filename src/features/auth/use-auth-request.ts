import { useState } from 'react';

import type { AuthFailure } from './auth-api';

/** What an account screen can tell the learner: a failure from Supabase, or a code that is not complete yet. */
export type Failure = AuthFailure | 'short-code';

export const FAILURE_KEYS = {
  'short-code': 'account.errors.shortCode',
  'invalid-email': 'account.errors.invalidEmail',
  'wrong-code': 'account.errors.wrongCode',
  'rate-limited': 'account.errors.rateLimited',
  network: 'account.errors.network',
  server: 'account.errors.server',
  unknown: 'account.errors.unknown',
} as const satisfies Record<Failure, string>;

/**
 * One request at a time for an account screen: a second tap while a request is out does nothing, and a failure is kept
 * to show under the field.
 */
export function useAuthRequest() {
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(request: () => Promise<AuthFailure | null>, onDone: () => void) {
    if (busy) return;
    setBusy(true);
    setFailure(null);
    const result = await request();
    setBusy(false);
    if (result === null) onDone();
    else setFailure(result);
  }

  return { failure, setFailure, busy, run };
}
