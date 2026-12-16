import type { AuthError } from '@supabase/supabase-js';

import {
  classifyAuthError,
  callAccountDeletion,
  looksLikeEmail,
  sendCode,
  sendDeletionCode,
  signOut,
  verifyCode,
} from './auth-api';
import { createTestAuth, ERRORS } from './test-auth';

describe('classifyAuthError', () => {
  it('tells a missing connection from a refusal', () => {
    expect(classifyAuthError(ERRORS.offline, 'send')).toBe('network');
    // The server answered (a 504 from a slow mail server): not the learner's connection.
    expect(classifyAuthError(ERRORS.serverTimeout, 'send')).toBe('server');
    // Supabase answers 500 when its mail server rejects the send.
    expect(classifyAuthError(ERRORS.mailFailed, 'send')).toBe('server');
    expect(classifyAuthError(ERRORS.rateLimited, 'send')).toBe('rate-limited');
  });

  it('treats an expired code like a wrong one', () => {
    expect(classifyAuthError(ERRORS.expired, 'verify')).toBe('wrong-code');
  });

  it('words a validation failure by the step it happened in', () => {
    expect(classifyAuthError(ERRORS.invalidEmail, 'send')).toBe('invalid-email');
    expect(classifyAuthError(ERRORS.invalidEmail, 'verify')).toBe('wrong-code');
  });
});

describe('the calls', () => {
  it('asks for a code, creating the account for a new address', async () => {
    const { auth, sent } = createTestAuth();
    const spy = jest.spyOn(auth, 'signInWithOtp');
    expect(await sendCode(auth, 'ana@example.com')).toBeNull();
    expect(sent).toEqual(['ana@example.com']);
    expect(spy).toHaveBeenCalledWith({ email: 'ana@example.com', options: { shouldCreateUser: true } });
  });

  it('reports why a code could not be sent or checked', async () => {
    const test = createTestAuth();
    test.failNext(ERRORS.rateLimited);
    expect(await sendCode(test.auth, 'ana@example.com')).toBe('rate-limited');
    test.failNext(ERRORS.expired);
    expect(await verifyCode(test.auth, 'ana@example.com', '123456')).toEqual({ failure: 'wrong-code' });
  });

  it('signs out of this phone only', async () => {
    const { auth } = createTestAuth();
    const spy = jest.spyOn(auth, 'signOut');
    expect(await signOut(auth)).toBeNull();
    expect(spy).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('the wait between two codes', () => {
  it.each([
    ['For security purposes, you can only request this after 33 seconds.', { waitSeconds: 33 }],
    ['For security purposes, you can only request this after 1 second.', { waitSeconds: 1 }],
    ['Email rate limit exceeded', 'rate-limited'],
  ])('reads %p', (message, failure) => {
    const error = { name: 'AuthApiError', status: 429, code: 'over_email_send_rate_limit', message } as unknown as AuthError;
    expect(classifyAuthError(error, 'send')).toEqual(failure);
  });
});

describe('deleting an account', () => {
  it('asks for a confirmation code without creating an account', async () => {
    const test = createTestAuth('ana@example.com');
    const spy = jest.spyOn(test.auth, 'signInWithOtp');
    expect(await sendDeletionCode(test.auth, 'ana@example.com')).toBeNull();
    expect(spy).toHaveBeenCalledWith({
      email: 'ana@example.com',
      options: { shouldCreateUser: false, emailRedirectTo: 'lyra://delete-account' },
    });
  });

  it('succeeds when the server deletes the account', async () => {
    const test = createTestAuth('ana@example.com');
    expect(await callAccountDeletion(test.client, 'delete_my_account')).toBeNull();
    expect(test.deletions()).toBe(1);
  });

  it.each([
    ['a sign-in that is too old', { code: '42501', message: 'sign in again' }, 403, 'wrong-code'],
    ['no answer at all', { code: '', message: 'Failed to fetch' }, 0, 'network'],
    ['the server failing', { code: 'XX000', message: 'boom' }, 503, 'server'],
    ['anything else', { code: '28000', message: 'not signed in' }, 400, 'unknown'],
  ] as const)('words %s for the learner', async (_name, error, status, failure) => {
    const test = createTestAuth('ana@example.com');
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    test.failNextDeletion(error, status);
    expect(await callAccountDeletion(test.client, 'delete_my_account')).toBe(failure);
  });
});

describe('looksLikeEmail', () => {
  it('accepts an address, with spaces around it', () => {
    expect(looksLikeEmail('  ana@example.com ')).toBe(true);
  });

  it.each(['', 'ana', 'ana@', 'ana@example', 'ana @example.com'])('refuses "%s"', (text) => {
    expect(looksLikeEmail(text)).toBe(false);
  });
});
