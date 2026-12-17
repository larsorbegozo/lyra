import type { FinishedSession } from '@/core/session';

import type { FetchPage } from './download-cursor';
import type { SendStudySessions } from './study-session-sync';
import { selectAfter } from './supabase-cursor';
import type { CursorQuery } from './supabase-cursor';

/** The part of the Supabase client that finished sessions use. The real client fits; tests pass a fake. */
export interface StudySessionsClient {
  from(table: 'study_sessions'): {
    upsert(
      rows: ServerStudySession[],
      options: { onConflict: 'id'; ignoreDuplicates: true },
    ): PromiseLike<{ error: { message: string } | null }>;
    select(columns: string): CursorQuery;
  };
}

/** A session as the server's `study_sessions` table stores it (`user_id` is filled in from the signed-in account). */
interface ServerStudySession {
  id: string;
  started_at: string;
  completed_at: string;
  local_date: string;
  answers: number;
  device_id: string;
  target_language: string;
  learner_language: string;
  timed_clock: string | null;
  timed_format: string | null;
  timed_seed: string | null;
  deck_id: string | null;
}

const SERVER_COLUMNS =
  'id, started_at, completed_at, local_date, answers, device_id, target_language, learner_language, ' +
  'timed_clock, timed_format, timed_seed, deck_id, received_at';

const toServerStudySession = (session: FinishedSession): ServerStudySession => ({
  id: session.id,
  started_at: session.startedAt,
  completed_at: session.completedAt,
  local_date: session.localDate,
  answers: session.answers,
  device_id: session.deviceId,
  target_language: session.targetLanguage,
  learner_language: session.learnerLanguage,
  timed_clock: session.run?.clock ?? null,
  timed_format: session.run?.format ?? null,
  timed_seed: session.run?.seed ?? null,
  deck_id: session.deckId ?? null,
});

export function sendStudySessionsToSupabase(client: StudySessionsClient): SendStudySessions {
  return async (sessions) => {
    const { error } = await client
      .from('study_sessions')
      .upsert(sessions.map(toServerStudySession), { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw new Error(`The server did not accept the study sessions: ${error.message}`);
  };
}

export function fetchStudySessionsFromSupabase(client: StudySessionsClient): FetchPage {
  return (after, limit) =>
    selectAfter(client.from('study_sessions').select(SERVER_COLUMNS), after, limit, 'study sessions');
}
