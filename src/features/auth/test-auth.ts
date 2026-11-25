// Test helper: a stand-in for Supabase Auth that answers the way the real one does, without a network. Used only by tests.
import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';
import type { AuthChangeEvent, AuthError, Session } from '@supabase/supabase-js';

import type { AuthClient } from './auth-api';

export const ERRORS = {
  expired: new AuthApiError('Token has expired or is invalid', 403, 'otp_expired'),
  rateLimited: new AuthApiError('Email rate limit exceeded', 429, 'over_email_send_rate_limit'),
  invalidEmail: new AuthApiError('Unable to validate email address', 400, 'validation_failed'),
  offline: new AuthRetryableFetchError('Failed to fetch', 0),
  mailFailed: new AuthApiError('Error sending confirmation email', 500, 'unexpected_failure'),
  serverTimeout: new AuthRetryableFetchError('Gateway Timeout', 504),
} as const;

export function sessionFor(email: string): Session {
  return {
    access_token: 'access',
    refresh_token: 'refresh',
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: 'user-1',
      email,
      aud: 'authenticated',
      app_metadata: {},
      user_metadata: {},
      created_at: '2026-11-25T00:00:00Z',
    },
  };
}

export interface TestAuth {
  auth: AuthClient;
  /** The addresses a code was asked for, in order. */
  sent: string[];
  verified: { email: string; token: string }[];
  /** The next call fails with this error. */
  failNext: (error: AuthError) => void;
}

type Listener = (event: AuthChangeEvent, session: Session | null) => void;

/** Starts signed out. `verifyOtp` succeeds and signs in the address it was given, like the real one. */
export function createTestAuth(): TestAuth {
  const listeners = new Set<Listener>();
  const sent: string[] = [];
  const verified: { email: string; token: string }[] = [];
  let next: AuthError | null = null;
  const takeFailure = () => {
    const error = next;
    next = null;
    return error;
  };
  const emit: Listener = (event, session) => listeners.forEach((listener) => listener(event, session));

  const auth: AuthClient = {
    signInWithOtp: async (credentials) => {
      if ('email' in credentials) sent.push(credentials.email);
      const error = takeFailure();
      if (error) return { data: { user: null, session: null }, error };
      return { data: { user: null, session: null, messageId: undefined }, error: null };
    },
    verifyOtp: async (params) => {
      if (!('email' in params)) throw new Error('The test auth only verifies email codes.');
      verified.push({ email: params.email, token: params.token });
      const error = takeFailure();
      if (error) return { data: { user: null, session: null }, error };
      const session = sessionFor(params.email);
      emit('SIGNED_IN', session);
      return { data: { user: session.user, session }, error: null };
    },
    signOut: async () => {
      const error = takeFailure();
      if (error) return { error };
      emit('SIGNED_OUT', null);
      return { error: null };
    },
    onAuthStateChange: (callback) => {
      listeners.add(callback);
      // Supabase reports the stored session right away; this one starts signed out.
      callback('INITIAL_SESSION', null);
      return { data: { subscription: { id: 'test', callback, unsubscribe: () => void listeners.delete(callback) } } };
    },
  };
  return { auth, sent, verified, failNext: (error) => (next = error) };
}
