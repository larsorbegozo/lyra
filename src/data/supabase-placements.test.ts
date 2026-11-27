import type { Placement } from '@/core/placement';

import { fetchPlacementsFromSupabase, sendPlacementsToSupabase } from './supabase-placements';
import type { PlacementsClient } from './supabase-placements';

const placement: Placement = {
  id: 'p1',
  packId: 'en:es',
  packVersion: 7,
  startChapterId: 'en:es/food-2',
  source: 'test',
  decidedAt: '2026-02-01T10:00:00.000Z',
  localDate: '2026-02-01',
  deviceId: 'device-a',
};

function fakeClient(error: { message: string } | null, rows: unknown[] = []) {
  const upsert = jest.fn(() => Promise.resolve({ error }));
  const limit = jest.fn(() => Promise.resolve({ data: rows, error }));
  const order = jest.fn(() => ({ limit }));
  const select = jest.fn(() => ({ order }));
  const client: PlacementsClient = { from: () => ({ upsert, select }) };
  return { client, upsert, order };
}

describe('placements on Supabase', () => {
  it('adds them ignoring ids the server already has', async () => {
    const { client, upsert } = fakeClient(null);
    await sendPlacementsToSupabase(client)([placement]);
    expect(upsert).toHaveBeenCalledWith(
      [expect.objectContaining({ id: 'p1', pack_id: 'en:es', start_chapter_id: 'en:es/food-2', decided_at: placement.decidedAt })],
      { onConflict: 'id', ignoreDuplicates: true },
    );
  });

  it('reads the newest first', async () => {
    const { client, order } = fakeClient(null, [{ id: 'p1' }]);
    expect(await fetchPlacementsFromSupabase(client)()).toEqual([{ id: 'p1' }]);
    expect(order).toHaveBeenCalledWith('decided_at', { ascending: false });
  });

  it('reports what the server refused', async () => {
    const { client } = fakeClient({ message: 'nope' });
    await expect(sendPlacementsToSupabase(client)([placement])).rejects.toThrow('nope');
    await expect(fetchPlacementsFromSupabase(client)()).rejects.toThrow('nope');
  });
});
