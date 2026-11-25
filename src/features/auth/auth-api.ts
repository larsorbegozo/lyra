import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import type { AuthError, SupabaseClient } from '@supabase/supabase-js';

/** The part of Supabase Auth that signing in with an emailed code uses. Tests pass a fake with the same shape. */
export type AuthClient = Pick<SupabaseClient['auth'], 'signInWithOtp' | 'verifyOtp' | 'signOut' | 'onAuthStateChange'>;

/** What went wrong, in the terms the screen explains to the learner. `null` from the calls below means it worked. */
export type AuthFailure = 'invalid-email' | 'wrong-code' | 'rate-limited' | 'network' | 'server' | 'unknown';

/**
 * How many digits the emailed code may have. The length is a Supabase setting (Authentication > Sign In / Providers >
 * Email) that can be changed without touching the app, so the app takes any length in Supabase's range and leaves
 * checking the code itself to the server.
 */
export const CODE_MIN_LENGTH = 6;
export const CODE_MAX_LENGTH = 10;

type Step = 'send' | 'verify';

/** Turns a Supabase Auth error into the few failures the screen words differently. */
export function classifyAuthError(error: AuthError, step: Step): AuthFailure {
  if (isAuthRetryableFetchError(error)) {
    // Status 0 means the request never got an answer. A 502, 503 or 504 is an answer: the server (or the mail server
    // behind it) is down or slow, which is not the learner's connection.
    return error.status === 0 ? 'network' : 'server';
  }
  // A 500 from signing in is the mail server behind Supabase refusing or failing to send, not something the learner did.
  if (error.status !== undefined && error.status >= 500) return 'server';
  if (error.status === 429 || error.code === 'over_email_send_rate_limit' || error.code === 'over_request_rate_limit') {
    return 'rate-limited';
  }
  // An expired code and a wrong one are the same to the learner: ask for a new one.
  if (error.code === 'otp_expired') return 'wrong-code';
  if (error.code === 'validation_failed' || error.code === 'email_address_invalid') {
    return step === 'send' ? 'invalid-email' : 'wrong-code';
  }
  return 'unknown';
}

/** Classifies the error and leaves what Supabase really said in the log, so a vague message can still be traced. */
function failed(error: AuthError, step: Step): AuthFailure {
  console.warn(`Sign-in ${step} failed: ${error.name} (status ${error.status}, code ${error.code}): ${error.message}`);
  return classifyAuthError(error, step);
}

/** Emails a code. An address Lyra has not seen creates the account (the same code signs both in). */
export async function sendCode(auth: AuthClient, email: string): Promise<AuthFailure | null> {
  const { error } = await auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  return error ? failed(error, 'send') : null;
}

/** Checks the code. On success the session is stored on the phone and `onAuthStateChange` reports it. */
export async function verifyCode(auth: AuthClient, email: string, code: string): Promise<AuthFailure | null> {
  const { error } = await auth.verifyOtp({ email, token: code, type: 'email' });
  return error ? failed(error, 'verify') : null;
}

/** Signs out of this phone only. Nothing the learner studied is removed: events and cards stay in SQLite. */
export async function signOut(auth: AuthClient): Promise<AuthFailure | null> {
  const { error } = await auth.signOut({ scope: 'local' });
  return error ? 'unknown' : null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A quick check before spending an email; Supabase is still the one that decides. */
export function looksLikeEmail(text: string): boolean {
  return EMAIL.test(text.trim());
}
