import { fetchProfileFromSupabase, sendProfileToSupabase } from './supabase-profiles';
import type { ProfilesClient } from './supabase-profiles';

type Upsert = Parameters<ReturnType<ProfilesClient['from']>['upsert']>;

function client(result: { data?: unknown; error?: { message: string } | null }) {
  const upserts: Upsert[] = [];
  const fake: ProfilesClient = {
    from: () => ({
      upsert: async (...args: Upsert) => {
        upserts.push(args);
        return { error: result.error ?? null };
      },
      select: () => ({ maybeSingle: async () => ({ data: result.data ?? null, error: result.error ?? null }) }),
    }),
  };
  return { fake, upserts };
}

describe('sending the profile', () => {
  it('upserts the account\'s row, with the account named', async () => {
    const { fake, upserts } = client({});
    await sendProfileToSupabase(fake, 'user-1')({ name: 'Lars', avatar: 'constellation-2', chosenAt: '2026-02-01T09:00:00.000Z' });
    expect(upserts).toEqual([
      [
        { user_id: 'user-1', display_name: 'Lars', avatar: 'constellation-2', updated_at: '2026-02-01T09:00:00.000Z' },
        { onConflict: 'user_id' },
      ],
    ]);
  });

  it('throws what the server said when it refuses', async () => {
    const { fake } = client({ error: { message: 'denied' } });
    await expect(sendProfileToSupabase(fake, 'u')({ name: '', avatar: 'auto', chosenAt: '2026-02-01T09:00:00.000Z' })).rejects.toThrow(
      'The server did not accept the profile: denied',
    );
  });
});

describe('reading the profile', () => {
  it('returns the row, or null when the account has none', async () => {
    expect(await fetchProfileFromSupabase(client({ data: { display_name: 'Ana' } }).fake)()).toEqual({ display_name: 'Ana' });
    expect(await fetchProfileFromSupabase(client({}).fake)()).toBeNull();
  });

  it('throws when it cannot be read', async () => {
    await expect(fetchProfileFromSupabase(client({ error: { message: 'offline' } }).fake)()).rejects.toThrow(
      'The profile could not be read from the server: offline',
    );
  });
});
