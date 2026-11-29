import type { ReviewEvent } from '@/core/learning';

import type { CursorQuery } from './supabase-cursor';
import { fetchEventsFromSupabase, sendEventsToSupabase } from './supabase-events';
import type { EventsClient } from './supabase-events';

const event: ReviewEvent = {
  id: '01890a5d-ac96-774b-bcce-b302099a8057',
  wordId: 'cat',
  exerciseType: 'word-match',
  rating: 'good',
  correct: true,
  hintsUsed: 1,
  responseTimeMs: 900,
  answeredAt: '2026-02-01T09:00:00.000Z',
  localDate: '2026-02-01',
  deviceId: 'device-1',
  targetLanguage: 'en',
  learnerLanguage: 'es',
  packVersion: 3,
};

function fakeClient(error: { message: string } | null, data: unknown[] | null = []) {
  const upsert = jest.fn(async () => ({ error }));
  const calls: string[] = [];
  const query: CursorQuery = {
    or: (filter) => (calls.push(`or ${filter}`), query),
    order: (column, { ascending }) => (calls.push(`order ${column} ${ascending ? 'asc' : 'desc'}`), query),
    limit: async (count) => (calls.push(`limit ${count}`), { data, error }),
  };
  const select = jest.fn(() => query);
  const from = jest.fn(() => ({ upsert, select }));
  const client: EventsClient = { from };
  return { client, from, upsert, select, calls };
}

describe('sendEventsToSupabase', () => {
  it('upserts the events into review_events, ignoring ids the server already has', async () => {
    const { client, from, upsert } = fakeClient(null);
    await sendEventsToSupabase(client)([event]);
    expect(from).toHaveBeenCalledWith('review_events');
    expect(upsert).toHaveBeenCalledWith(
      [
        {
          id: event.id,
          word_id: 'cat',
          exercise_type: 'word-match',
          rating: 'good',
          correct: true,
          hints_used: 1,
          response_time_ms: 900,
          answered_at: '2026-02-01T09:00:00.000Z',
          local_date: '2026-02-01',
          device_id: 'device-1',
          target_language: 'en',
          learner_language: 'es',
          pack_version: 3,
          run_id: null,
        },
      ],
      { onConflict: 'id', ignoreDuplicates: true },
    );
  });

  it('throws when the server refuses, so the events stay waiting', async () => {
    const { client } = fakeClient({ message: 'JWT expired' });
    await expect(sendEventsToSupabase(client)([event])).rejects.toThrow('JWT expired');
  });
});

describe('fetchEventsFromSupabase', () => {
  it('reads from the start in the order the events reached the server', async () => {
    const { client, select, calls } = fakeClient(null, [{ id: 'a' }]);
    expect(await fetchEventsFromSupabase(client)(null, 500)).toEqual([{ id: 'a' }]);
    expect(select).toHaveBeenCalledWith(expect.stringContaining('received_at'));
    expect(calls).toEqual(['order received_at asc', 'order id asc', 'limit 500']);
  });

  it('asks only for what comes after the cursor, with the id breaking ties on the same timestamp', async () => {
    const { client, calls } = fakeClient(null);
    await fetchEventsFromSupabase(client)({ receivedAt: '2026-11-25T19:36:00.123456+00:00', rowId: 'abc' }, 10);
    expect(calls[0]).toBe(
      'or received_at.gt."2026-11-25T19:36:00.123456+00:00",and(received_at.eq."2026-11-25T19:36:00.123456+00:00",id.gt.abc)',
    );
  });

  it('throws when the server refuses, and treats no rows as an empty page', async () => {
    await expect(fetchEventsFromSupabase(fakeClient({ message: 'JWT expired' }).client)(null, 10)).rejects.toThrow('JWT expired');
    expect(await fetchEventsFromSupabase(fakeClient(null, null).client)(null, 10)).toEqual([]);
  });
});
