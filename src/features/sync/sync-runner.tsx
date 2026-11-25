import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';

import { uploadPendingEvents } from '@/data/event-upload';
import { sendEventsToSupabase } from '@/data/supabase-events';
import { useAuthSession } from '@/features/auth/use-auth-session';
import { useSupabaseClient } from '@/features/auth/use-supabase-client';
import { useDatabase } from '@/features/startup/database-provider';

import { createSyncer, setSyncRequest } from './syncer';

/**
 * While a learner is signed in, sends the answers the server has not received yet: right after signing in, whenever the
 * app comes back to the foreground, and when a study session ends (`requestSync`). Offline or failing is normal: the
 * answers stay on the phone and go up on the next try. Studying never waits for it.
 */
function SyncWhileSignedIn({ client }: { client: SupabaseClient }) {
  const { db } = useDatabase();
  const session = useAuthSession(client.auth);
  const signedIn = session.status === 'signedIn';

  useEffect(() => {
    if (!signedIn) return;
    const send = sendEventsToSupabase(client);
    const request = createSyncer(async () => {
      await uploadPendingEvents(db, send, () => new Date());
    });
    setSyncRequest(request);
    request();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') request();
    });
    return () => {
      subscription.remove();
      setSyncRequest(null);
    };
  }, [signedIn, db, client]);

  return null;
}

/** Mounted once, below the database. Renders nothing; does nothing when the app has no Supabase settings. */
export function SyncRunner() {
  const client = useSupabaseClient();
  return client === null ? null : <SyncWhileSignedIn client={client} />;
}
