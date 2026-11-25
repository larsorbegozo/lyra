import { classifyAuthError, looksLikeEmail, sendCode, signOut, verifyCode } from './auth-api';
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
    expect(await verifyCode(test.auth, 'ana@example.com', '123456')).toBe('wrong-code');
  });

  it('signs out of this phone only', async () => {
    const { auth } = createTestAuth();
    const spy = jest.spyOn(auth, 'signOut');
    expect(await signOut(auth)).toBeNull();
    expect(spy).toHaveBeenCalledWith({ scope: 'local' });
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
