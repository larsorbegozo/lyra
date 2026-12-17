import { erasePhoneProgress, forgetAccountSync } from './erase-progress';
import { migrate } from './migrate';
import { fetchPremiumUntil, hasPremium, savePremiumUntil } from './premium';
import type { PremiumClient } from './premium';
import { createTestDatabase } from './test-database';

const now = new Date('2026-12-17T12:00:00.000Z');
const later = new Date('2027-01-17T12:00:00.000Z');

async function phone() {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

const answering = (data: unknown, error: { message: string } | null = null): PremiumClient => ({
  from: () => ({ select: () => ({ maybeSingle: () => Promise.resolve({ data, error }) }) }),
});

describe('Premium on the phone', () => {
  it('is off until a date was read', async () => {
    expect(await hasPremium(await phone(), now)).toBe(false);
  });

  it('lasts until the stored date, with no connection needed to end', async () => {
    const db = await phone();
    await savePremiumUntil(db, later, now);
    expect(await hasPremium(db, now)).toBe(true);
    expect(await hasPremium(db, later)).toBe(false);
  });

  it('ends when the server says the account has none', async () => {
    const db = await phone();
    await savePremiumUntil(db, later, now);
    await savePremiumUntil(db, null, now);
    expect(await hasPremium(db, now)).toBe(false);
  });

  it.each([
    ['erasing the phone', erasePhoneProgress],
    ['forgetting a deleted account', forgetAccountSync],
  ])('does not survive %s', async (_name, leave) => {
    const db = await phone();
    await savePremiumUntil(db, later, now);
    await leave(db);
    expect(await hasPremium(db, now)).toBe(false);
  });
});

describe('fetchPremiumUntil', () => {
  it('reads the date', async () => {
    expect(await fetchPremiumUntil(answering({ premium_until: '2027-01-17T12:00:00+00:00' }))).toEqual(later);
  });

  it('reads no row as no Premium', async () => {
    expect(await fetchPremiumUntil(answering(null))).toBeNull();
  });

  it.each([{}, { premium_until: 'soon' }, { premium_until: 5 }])('refuses %p', async (data) => {
    await expect(fetchPremiumUntil(answering(data))).rejects.toThrow('not a date');
  });

  it('fails when the server does', async () => {
    await expect(fetchPremiumUntil(answering(null, { message: 'down' }))).rejects.toThrow('down');
  });
});
