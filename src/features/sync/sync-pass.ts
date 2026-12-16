import type { SupabaseClient } from '@supabase/supabase-js';

import { createScheduler } from '@/core/learning';
import { restoreEvents } from '@/data/event-download';
import { uploadPendingEvents } from '@/data/event-upload';
import { restorePartUnlocks, uploadPendingPartUnlocks } from '@/data/part-unlock-sync';
import { claimPhone } from '@/data/phone-owner';
import { restorePlacements, uploadPendingPlacements } from '@/data/placement-sync';
import { syncProfile } from '@/data/profile-sync';
import type { SqlDatabase } from '@/data/sql-database';
import { restoreStudySessions, uploadPendingStudySessions } from '@/data/study-session-sync';
import { fetchEventsFromSupabase, sendEventsToSupabase } from '@/data/supabase-events';
import { fetchPartUnlocksFromSupabase, sendPartUnlocksToSupabase } from '@/data/supabase-part-unlocks';
import { fetchPlacementsFromSupabase, sendPlacementsToSupabase } from '@/data/supabase-placements';
import { profilePhotosOnSupabase } from '@/data/supabase-profile-photos';
import { fetchProfileFromSupabase, sendProfileToSupabase } from '@/data/supabase-profiles';
import { fetchStudySessionsFromSupabase, sendStudySessionsToSupabase } from '@/data/supabase-study-sessions';
import { sendTermsToSupabase } from '@/data/supabase-terms';
import { uploadPendingTerms } from '@/data/terms-acceptance';
import { requestReminders } from '@/features/reminders/request-reminders';

import { onlyAs } from './only-as';
import { syncProgress } from './sync-progress';

/**
 * One full pass between this phone and `userId`'s account: the terms first, then the answers both ways, then placements,
 * finished sessions, opened parts and the profile. Resolves to false, having touched nothing, when the phone holds another
 * account's progress. Run it inside `exclusively`.
 */
export function createSyncPass(client: SupabaseClient, db: SqlDatabase, userId: string): () => Promise<boolean> {
  // The client sends every request with whoever is signed in at that moment, so each request checks it is still `userId`.
  const bound = onlyAs(userId, async () => {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return data.session?.user.id ?? null;
  });
  const send = bound(sendEventsToSupabase(client));
  const fetchPage = bound(fetchEventsFromSupabase(client));
  const sendTerms = bound(sendTermsToSupabase(client));
  const sendPlacements = bound(sendPlacementsToSupabase(client));
  const fetchPlacements = bound(fetchPlacementsFromSupabase(client));
  const sendSessions = bound(sendStudySessionsToSupabase(client));
  const fetchSessions = bound(fetchStudySessionsFromSupabase(client));
  const sendUnlocks = bound(sendPartUnlocksToSupabase(client));
  const fetchUnlocks = bound(fetchPartUnlocksFromSupabase(client));
  const fetchProfile = bound(fetchProfileFromSupabase(client));
  const sendProfile = bound(sendProfileToSupabase(client, userId));
  const rawPhotos = profilePhotosOnSupabase(client, userId);
  const photos = { upload: bound(rawPhotos.upload), download: bound(rawPhotos.download) };
  const now = () => new Date();
  const scheduler = createScheduler();

  return async () => {
    if (!(await claimPhone(db, userId, now()))) return false;
    // First what the learner agreed to, so the server has it before any of their answers.
    await uploadPendingTerms(db, userId, sendTerms, now);
    const restored = await restoreEvents(db, await scheduler, userId, fetchPage, now);
    syncProgress.count({ restored: restored.added });
    syncProgress.count({ sent: await uploadPendingEvents(db, send, now) });
    // After the answers, so that trouble with placements or sessions never holds them back.
    syncProgress.reach('journey');
    await uploadPendingPlacements(db, sendPlacements, now);
    await restorePlacements(db, fetchPlacements, now);
    await uploadPendingStudySessions(db, sendSessions, now);
    await restoreStudySessions(db, userId, fetchSessions, now);
    await uploadPendingPartUnlocks(db, sendUnlocks, now);
    await restorePartUnlocks(db, userId, fetchUnlocks, now);
    syncProgress.reach('profile');
    await syncProfile(db, fetchProfile, sendProfile, photos);
    // What was restored, opened parts included, can change what there is to remind about.
    requestReminders();
    return true;
  };
}
