import type { PartUnlock } from '@/core/keys';

import { sendPartUnlocksToSupabase } from './supabase-part-unlocks';
import type { PartUnlocksClient } from './supabase-part-unlocks';

const unlock: PartUnlock = {
  id: 'u1',
  packId: 'en:es',
  packVersion: 9,
  partId: 'en:es/food.1',
  source: 'key',
  unlockedAt: '2026-01-02T10:00:00.000Z',
  localDate: '2026-01-02',
  deviceId: 'device-a',
};

function fakeClient(error: { message: string } | null) {
  const upsert = jest.fn(async () => ({ error }));
  const client = { from: () => ({ upsert }) } as unknown as PartUnlocksClient;
  return { client, upsert };
}

describe('sendPartUnlocksToSupabase', () => {
  it('sends the server\'s columns and ignores an id it already has', async () => {
    const { client, upsert } = fakeClient(null);
    await sendPartUnlocksToSupabase(client)([unlock]);
    expect(upsert).toHaveBeenCalledWith(
      [expect.objectContaining({ id: 'u1', part_id: 'en:es/food.1', source: 'key', unlocked_at: unlock.unlockedAt })],
      { onConflict: 'id', ignoreDuplicates: true },
    );
  });

  it('reports what the server refused', async () => {
    const { client } = fakeClient({ message: 'nope' });
    await expect(sendPartUnlocksToSupabase(client)([unlock])).rejects.toThrow('nope');
  });
});
