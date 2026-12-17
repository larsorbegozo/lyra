import type { SupabaseClient } from '@supabase/supabase-js';

import type { FetchPage } from './download-cursor';
import type { SendEvents } from './event-upload';
import { selectAfter } from './supabase-cursor';

const TABLE = 'deck_review_events';

const COLUMNS =
  'id, card_id, exercise_type, rating, correct, hints_used, response_time_ms, answered_at, local_date, device_id, target_language, learner_language, received_at';

/** Uploads deck answers. An id the server already has is ignored, so uploading is safe to repeat. */
export function sendDeckEventsToSupabase(client: SupabaseClient): SendEvents {
  return async (events) => {
    const { error } = await client.from(TABLE).upsert(
      events.map((event) => ({
        id: event.id,
        card_id: event.wordId,
        exercise_type: event.exerciseType,
        rating: event.rating,
        correct: event.correct,
        hints_used: event.hintsUsed,
        response_time_ms: event.responseTimeMs,
        answered_at: event.answeredAt,
        local_date: event.localDate,
        device_id: event.deviceId,
        target_language: event.targetLanguage,
        learner_language: event.learnerLanguage,
      })),
      { onConflict: 'id', ignoreDuplicates: true },
    );
    if (error) throw new Error(`The server did not accept the deck answers: ${error.message}`);
  };
}

export function fetchDeckEventsFromSupabase(client: SupabaseClient): FetchPage {
  return (after, limit) => selectAfter(client.from(TABLE).select(COLUMNS), after, limit, 'deck answers');
}
