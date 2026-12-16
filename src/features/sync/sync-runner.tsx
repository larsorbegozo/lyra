import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';

import { coalesce } from '@/core/background/background-task';
import { claimPhone } from '@/data/phone-owner';
import { useAuthSession } from '@/features/auth/use-auth-session';
import { useSupabaseClient } from '@/features/auth/use-supabase-client';
import { useDatabase } from '@/features/startup/database-provider';

import { exclusively } from './exclusively';
import { setOtherAccountFound } from './other-account';
import { createSyncPass } from './sync-pass';
import { isOfflineError, syncProgress } from './sync-progress';
import { notifySyncFinished, setSyncRequest } from './syncer';

/**
 * While a learner is signed in, keeps this phone and the account's answers on the server the same: first it reads the
 * answers the phone does not have (a new phone, or another one the learner studies on) and rebuilds the cards they change,
 * then it sends the answers the server does not have. Before both, it sends any terms acceptance still waiting, and after
 * both it sends and reads the placements (where teaching starts) and the finished sessions (the streak), then the opened parts and the profile (name, avatar and photo, the later choice winning). It runs right after signing in, whenever the app comes back to the
 * foreground, and when a study session ends (`requestSync`). Offline or failing is normal: nothing is lost and the next
 * try carries on. Studying never waits for it. A phone that holds another account's progress is not synced at all, and
 * `OtherAccountGate` asks the learner what to do.
 */
function SyncWhileSignedIn({ client }: { client: SupabaseClient }) {
  const { db } = useDatabase();
  const session = useAuthSession(client.auth);
  const userId = session.status === 'signedIn' ? session.userId : null;

  useEffect(() => {
    if (userId === null) return;
    const pass = createSyncPass(client, db, userId);
    const request = coalesce(
      () =>
        exclusively(async () => {
          syncProgress.begin();
          try {
            // Settled before anything that needs the network, so a phone just taken over is not left behind the question.
            const owns = await claimPhone(db, userId, new Date());
            setOtherAccountFound(owns ? null : userId);
            if (owns) await pass();
            syncProgress.finish();
          } catch (error) {
            syncProgress.fail(isOfflineError(error));
            throw error;
          } finally {
            // What was restored, even by a pass that stopped partway, is on the phone: screens read it again.
            notifySyncFinished();
          }
        }),
      'The answers could not be uploaded yet; they will be tried again.',
    );
    setSyncRequest(request);
    request();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') request();
    });
    return () => {
      subscription.remove();
      setSyncRequest(null);
      syncProgress.reset();
      setOtherAccountFound(null);
    };
  }, [userId, db, client]);

  return null;
}

/** Mounted once, below the database. Renders nothing; does nothing when the app has no Supabase settings. */
export function SyncRunner() {
  const client = useSupabaseClient();
  return client === null ? null : <SyncWhileSignedIn client={client} />;
}
