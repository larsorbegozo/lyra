import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';

import { coalesce } from '@/core/background/background-task';
import { createScheduler } from '@/core/learning';
import { restoreEvents } from '@/data/event-download';
import { uploadPendingEvents } from '@/data/event-upload';
import { restorePartUnlocks, uploadPendingPartUnlocks } from '@/data/part-unlock-sync';
import { restorePlacements, uploadPendingPlacements } from '@/data/placement-sync';
import { syncProfile } from '@/data/profile-sync';
import { fetchEventsFromSupabase, sendEventsToSupabase } from '@/data/supabase-events';
import { fetchPartUnlocksFromSupabase, sendPartUnlocksToSupabase } from '@/data/supabase-part-unlocks';
import { restoreStudySessions, uploadPendingStudySessions } from '@/data/study-session-sync';
import { fetchPlacementsFromSupabase, sendPlacementsToSupabase } from '@/data/supabase-placements';
import { profilePhotosOnSupabase } from '@/data/supabase-profile-photos';
import { fetchProfileFromSupabase, sendProfileToSupabase } from '@/data/supabase-profiles';
import { fetchStudySessionsFromSupabase, sendStudySessionsToSupabase } from '@/data/supabase-study-sessions';
import { sendTermsToSupabase } from '@/data/supabase-terms';
import { uploadPendingTerms } from '@/data/terms-acceptance';
import { useAuthSession } from '@/features/auth/use-auth-session';
import { useSupabaseClient } from '@/features/auth/use-supabase-client';
import { requestReminders } from '@/features/reminders/request-reminders';
import { useDatabase } from '@/features/startup/database-provider';

import { isOfflineError, syncProgress } from './sync-progress';
import { notifySyncFinished, setSyncRequest } from './syncer';

/**
 * While a learner is signed in, keeps this phone and the account's answers on the server the same: first it reads the
 * answers the phone does not have (a new phone, or another one the learner studies on) and rebuilds the cards they change,
 * then it sends the answers the server does not have. Before both, it sends any terms acceptance still waiting, and after
 * both it sends and reads the placements (where teaching starts) and the finished sessions (the streak), then the opened parts and the profile (name, avatar and photo, the later choice winning). It runs right after signing in, whenever the app comes back to the
 * foreground, and when a study session ends (`requestSync`). Offline or failing is normal: nothing is lost and the next
 * try carries on. Studying never waits for it.
 */
function SyncWhileSignedIn({ client }: { client: SupabaseClient }) {
  const { db } = useDatabase();
  const session = useAuthSession(client.auth);
  const userId = session.status === 'signedIn' ? session.userId : null;

  useEffect(() => {
    if (userId === null) return;
    const send = sendEventsToSupabase(client);
    const fetchPage = fetchEventsFromSupabase(client);
    const sendTerms = sendTermsToSupabase(client);
    const sendPlacements = sendPlacementsToSupabase(client);
    const fetchPlacements = fetchPlacementsFromSupabase(client);
    const sendSessions = sendStudySessionsToSupabase(client);
    const fetchSessions = fetchStudySessionsFromSupabase(client);
    const sendUnlocks = sendPartUnlocksToSupabase(client);
    const fetchUnlocks = fetchPartUnlocksFromSupabase(client);
    const fetchProfile = fetchProfileFromSupabase(client);
    const sendProfile = sendProfileToSupabase(client, userId);
    const photos = profilePhotosOnSupabase(client, userId);
    const now = () => new Date();
    const scheduler = createScheduler();
    const request = coalesce(async () => {
      syncProgress.begin();
      try {
        await syncEverything();
        syncProgress.finish();
      } catch (error) {
        syncProgress.fail(isOfflineError(error));
        throw error;
      } finally {
        // What was restored, even by a pass that stopped partway, is on the phone: screens read it again.
        notifySyncFinished();
      }
    }, 'The answers could not be uploaded yet; they will be tried again.');
    const syncEverything = async () => {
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
    };
    setSyncRequest(request);
    request();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') request();
    });
    return () => {
      subscription.remove();
      setSyncRequest(null);
      syncProgress.reset();
    };
  }, [userId, db, client]);

  return null;
}

/** Mounted once, below the database. Renders nothing; does nothing when the app has no Supabase settings. */
export function SyncRunner() {
  const client = useSupabaseClient();
  return client === null ? null : <SyncWhileSignedIn client={client} />;
}
