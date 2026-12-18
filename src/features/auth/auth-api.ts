import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import type { AuthError, SupabaseClient } from '@supabase/supabase-js';

import type { DeckImagesClient } from '@/data/supabase-deck-images';
import type { PhotosClient } from '@/data/supabase-profile-photos';

/** The part of Supabase Auth that signing in with an emailed code uses. Tests pass a fake with the same shape. */
export type AuthClient = Pick<SupabaseClient['auth'], 'signInWithOtp' | 'verifyOtp' | 'signOut' | 'onAuthStateChange'>;

/** What went wrong, in the terms the screen explains to the learner. `null` from the calls below means it worked. */
export type AuthFailure =
  | 'invalid-email'
  | 'wrong-code'
  | 'rate-limited'
  | 'network'
  | 'server'
  | 'unknown'
  /** A code was sent to this address moments ago; Supabase says how long until it will send another. */
  | { waitSeconds: number };

/**
 * How many digits the emailed code has. It is a Supabase setting (Authentication > Sign In / Providers > Email > Email
 * OTP Length) and must be 6 there: the app asks for exactly this many.
 */
export const CODE_LENGTH = 6;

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
    // Only the per-address limit names a wait. If Supabase ever words it differently, this is the general message again.
    const wait = /after (\d+) seconds?/.exec(error.message);
    return wait ? { waitSeconds: Number(wait[1]) } : 'rate-limited';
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

type CodeOptions = { shouldCreateUser: boolean; emailRedirectTo?: string };

async function emailCode(auth: AuthClient, email: string, options: CodeOptions): Promise<AuthFailure | null> {
  const { error } = await auth.signInWithOtp({ email, options });
  return error ? failed(error, 'send') : null;
}

/** Emails a code. An address Lyra has not seen creates the account (the same code signs both in). */
export const sendCode = (auth: AuthClient, email: string) => emailCode(auth, email, { shouldCreateUser: true });

/**
 * Emails a code to confirm deleting the account of this address. It never creates an account. Nothing opens the address:
 * it is how the email template (one for every code) knows to word this email as a deletion, so it must equal the one in
 * the template and be in Supabase's allowed redirect URLs.
 */
export const sendDeletionCode = (auth: AuthClient, email: string) =>
  emailCode(auth, email, { shouldCreateUser: false, emailRedirectTo: 'lyra://delete-account' });

/**
 * The part of the Supabase client that deleting an account uses: sign-in with a code, the server function, and the
 * storage that holds the account's photo and card pictures (which the server function cannot remove).
 */
/** The server's side of deleting an account: asking to, checking that it may happen, and doing it. */
export type DeletionFunction = 'request_account_deletion' | 'check_account_deletion' | 'delete_my_account';

export type DeleteAccountClient = PhotosClient &
  DeckImagesClient & {
    auth: AuthClient;
    rpc(fn: DeletionFunction): PromiseLike<{ error: { code: string; message: string } | null; status: number }>;
  };

/**
 * Calls one step of deleting the signed-in learner's account. The server only checks or deletes for a sign-in with an
 * emailed code that is recent (5 minutes) and came after `request_account_deletion`. Nothing on this phone changes here.
 */
export async function callAccountDeletion(client: DeleteAccountClient, fn: DeletionFunction): Promise<AuthFailure | null> {
  const { error, status } = await client.rpc(fn);
  if (!error) return null;
  console.warn(`${fn} failed (status ${status}, code ${error.code}): ${error.message}`);
  // 42501: the sign-in is too old or older than the request, which the learner fixes with a new code, like a wrong one.
  if (error.code === '42501') return 'wrong-code';
  // Status 0 means the request never got an answer.
  if (status === 0) return 'network';
  return status >= 500 ? 'server' : 'unknown';
}

/** The account a code signed in to, or why it did not. */
export type SignInResult = { failure: null; userId: string } | { failure: AuthFailure };

/** Checks the code. On success the session is stored on the phone and `onAuthStateChange` reports it. */
export async function verifyCode(auth: AuthClient, email: string, code: string): Promise<SignInResult> {
  const { data, error } = await auth.verifyOtp({ email, token: code, type: 'email' });
  if (error) return { failure: failed(error, 'verify') };
  return data.user ? { failure: null, userId: data.user.id } : { failure: 'unknown' };
}

/** Signs out of this phone only, and removes nothing by itself. Signing out from Cuenta goes through `leaveAccount`. */
export async function signOut(auth: AuthClient): Promise<AuthFailure | null> {
  const { error } = await auth.signOut({ scope: 'local' });
  return error ? 'unknown' : null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A quick check before spending an email; Supabase is still the one that decides. */
export function looksLikeEmail(text: string): boolean {
  return EMAIL.test(text.trim());
}
