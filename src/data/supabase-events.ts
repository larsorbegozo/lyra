import type { ReviewEvent } from '@/core/learning';

import type { DownloadCursor, FetchEventPage } from './event-download';
import type { SendEvents } from './event-upload';

/** The part of the Supabase client that uploading events uses. The real client fits; tests pass a fake. */
export interface EventsClient {
  from(table: 'review_events'): {
    upsert(
      rows: ServerEvent[],
      options: { onConflict: 'id'; ignoreDuplicates: true },
    ): PromiseLike<{ error: { message: string } | null }>;
    select(columns: string): EventsQuery;
  };
}

/** The reading side of the same table: filters, order and a limit, ending in the rows. */
export interface EventsQuery {
  or(filter: string): EventsQuery;
  order(column: string, options: { ascending: boolean }): EventsQuery;
  limit(count: number): PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>;
}

/** A review event as the server's `review_events` table stores it (`user_id` is filled in from the signed-in account). */
interface ServerEvent {
  id: string;
  word_id: string;
  exercise_type: string;
  rating: string | null;
  correct: boolean;
  hints_used: number;
  response_time_ms: number;
  answered_at: string;
  local_date: string;
  device_id: string;
  target_language: string;
  learner_language: string;
  pack_version: number;
}

function toServerEvent(event: ReviewEvent): ServerEvent {
  return {
    id: event.id,
    word_id: event.wordId,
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
    pack_version: event.packVersion,
  };
}

/**
 * Uploads events to `review_events`. An event whose id the server already has is ignored (`ON CONFLICT DO NOTHING`),
 * which is what makes uploading safe to repeat. Row Level Security only lets a signed-in learner insert their own.
 */
export function sendEventsToSupabase(client: EventsClient): SendEvents {
  return async (events) => {
    const { error } = await client
      .from('review_events')
      .upsert(events.map(toServerEvent), { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw new Error(`The server did not accept the events: ${error.message}`);
  };
}

const SERVER_COLUMNS =
  'id, word_id, exercise_type, rating, correct, hints_used, response_time_ms, answered_at, local_date, device_id, target_language, learner_language, pack_version, received_at';

/**
 * Reads the signed-in account's events in the order they reached the server (`received_at`, then `id`), starting after
 * the cursor. Row Level Security keeps every other account's rows out, so no filter on the account is needed. `received_at`
 * is the server's own clock, so an event another phone uploaded late still comes after everything already read, even
 * if it was answered earlier.
 */
export function fetchEventsFromSupabase(client: EventsClient): FetchEventPage {
  return async (after: DownloadCursor | null, limit: number) => {
    let query = client.from('review_events').select(SERVER_COLUMNS);
    if (after) {
      const time = `"${after.receivedAt}"`;
      query = query.or(`received_at.gt.${time},and(received_at.eq.${time},id.gt.${after.eventId})`);
    }
    const { data, error } = await query
      .order('received_at', { ascending: true })
      .order('id', { ascending: true })
      .limit(limit);
    if (error) throw new Error(`The events could not be read from the server: ${error.message}`);
    return data ?? [];
  };
}
