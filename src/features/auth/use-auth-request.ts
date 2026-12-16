import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CODE_LENGTH } from './auth-api';
import type { AuthFailure } from './auth-api';

/** What an account screen can tell the learner: a failure from Supabase, or a code that is not complete yet. */
export type Failure = AuthFailure | 'short-code';

const FAILURE_KEYS = {
  'short-code': 'account.errors.shortCode',
  'invalid-email': 'account.errors.invalidEmail',
  'wrong-code': 'account.errors.wrongCode',
  'rate-limited': 'account.errors.rateLimited',
  network: 'account.errors.network',
  server: 'account.errors.server',
  unknown: 'account.errors.unknown',
} as const satisfies Record<Extract<Failure, string>, string>;

/** Puts a failure into words, in the interface language. */
export function useFailureText() {
  const { t } = useTranslation();
  return (failure: Failure) =>
    typeof failure === 'string'
      ? t(FAILURE_KEYS[failure], { length: CODE_LENGTH })
      : t('account.errors.wait', { count: failure.waitSeconds });
}

/**
 * One request at a time for an account screen: a second tap while a request is out does nothing, and a failure is kept
 * to show under the field. A wait counts down by itself and goes away when it is over.
 */
export function useAuthRequest() {
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (failure === null || typeof failure === 'string') return;
    const timer = setTimeout(
      () => setFailure(failure.waitSeconds > 1 ? { waitSeconds: failure.waitSeconds - 1 } : null),
      1000,
    );
    return () => clearTimeout(timer);
  }, [failure]);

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
