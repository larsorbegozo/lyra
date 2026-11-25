import type { ReviewEvent } from '@/core/learning';

import { sendEventsToSupabase } from './supabase-events';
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

function fakeClient(error: { message: string } | null) {
  const upsert = jest.fn(async () => ({ error }));
  const from = jest.fn(() => ({ upsert }));
  const client: EventsClient = { from };
  return { client, from, upsert };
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
