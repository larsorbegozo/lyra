import { migrate } from './migrate';
import { sendTermsToSupabase } from './supabase-terms';
import type { TermsClient } from './supabase-terms';
import { recordTermsAcceptance, uploadPendingTerms } from './terms-acceptance';
import type { TermsAcceptance } from './terms-acceptance';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';

const accepted = new Date('2026-02-01T09:00:00.000Z');
const clock = () => new Date('2026-02-02T09:00:00.000Z');

async function database(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

/** Everything a pass for this account would send. */
async function sentFor(db: SqlDatabase, userId: string) {
  const sent: TermsAcceptance[] = [];
  await uploadPendingTerms(db, userId, async (batch) => void sent.push(...batch), clock);
  return sent;
}

describe('uploadPendingTerms', () => {
  it('sends a recorded acceptance once, with its version and time', async () => {
    const db = await database();
    await recordTermsAcceptance(db, 'user-a', '2026-01-15', accepted);
    expect(await sentFor(db, 'user-a')).toEqual([
      { id: expect.any(String), userId: 'user-a', termsVersion: '2026-01-15', acceptedAt: accepted.toISOString() },
    ]);
    expect(await sentFor(db, 'user-a')).toEqual([]);
  });

  it('keeps it waiting when sending fails', async () => {
    const db = await database();
    await recordTermsAcceptance(db, 'user-a', '2026-01-15', accepted);
    await expect(
      uploadPendingTerms(
        db,
        'user-a',
        async () => {
          throw new Error('offline');
        },
        clock,
      ),
    ).rejects.toThrow('offline');
    expect(await sentFor(db, 'user-a')).toHaveLength(1);
  });

  it('never sends one account’s acceptance while another is signed in', async () => {
    const db = await database();
    await recordTermsAcceptance(db, 'user-a', '2026-01-15', accepted);
    expect(await sentFor(db, 'user-b')).toEqual([]);
    expect(await sentFor(db, 'user-a')).toHaveLength(1);
  });

  it('does not call the server when nothing is waiting', async () => {
    const send = jest.fn();
    await uploadPendingTerms(await database(), 'user-a', send, clock);
    expect(send).not.toHaveBeenCalled();
  });
});

describe('sendTermsToSupabase', () => {
  const acceptance: TermsAcceptance = {
    id: '01890a5d-ac96-774b-bcce-b302099a8057',
    userId: 'user-a',
    termsVersion: '2026-01-15',
    acceptedAt: accepted.toISOString(),
  };

  function fakeClient(error: { message: string } | null) {
    const upsert = jest.fn(async () => ({ error }));
    const from = jest.fn(() => ({ upsert }));
    const client: TermsClient = { from };
    return { client, from, upsert };
  }

  it('upserts into terms_acceptances, ignoring ids the server already has', async () => {
    const { client, from, upsert } = fakeClient(null);
    await sendTermsToSupabase(client)([acceptance]);
    expect(from).toHaveBeenCalledWith('terms_acceptances');
    expect(upsert).toHaveBeenCalledWith(
      [{ id: acceptance.id, user_id: 'user-a', terms_version: '2026-01-15', accepted_at: acceptance.acceptedAt }],
      { onConflict: 'id', ignoreDuplicates: true },
    );
  });

  it('throws when the server refuses', async () => {
    await expect(sendTermsToSupabase(fakeClient({ message: 'JWT expired' }).client)([acceptance])).rejects.toThrow('JWT expired');
  });
});
