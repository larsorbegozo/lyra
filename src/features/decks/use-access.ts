import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { fetchPremiumUntil, hasPremium, savePremiumUntil } from '@/data/premium';
import { useAuthSession } from '@/features/auth/use-auth-session';
import { useSupabaseClient } from '@/features/auth/use-supabase-client';
import { useReloadableFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { onlyAs } from '@/features/sync/only-as';

export type Access = 'loading' | 'signedOut' | 'locked' | 'open';

/**
 * Whether Mis mazos is open for whoever uses this phone. What the phone remembers answers at once, offline too; while
 * signed in, the server is asked again each time a screen of Mis mazos comes into view.
 */
export function useAccess(): Access {
  const { db } = useDatabase();
  const client = useSupabaseClient();
  const session = useAuthSession(client?.auth ?? null);
  const userId = session.status === 'signedIn' ? session.userId : null;

  const load = useCallback(() => hasPremium(db, new Date()), [db]);
  const [premium, reload] = useReloadableFocusLoad(load, 'Premium');

  useFocusEffect(
    useCallback(() => {
      if (client === null || userId === null) return;
      const signedInAs = async () => (await client.auth.getSession()).data.session?.user.id ?? null;
      onlyAs(userId, signedInAs)(() => fetchPremiumUntil(client))()
        .then((until) => savePremiumUntil(db, until, new Date()))
        .then(reload, (error: unknown) => console.warn('Premium could not be refreshed.', error));
    }, [client, userId, db, reload]),
  );

  if (session.status === 'loading' || premium.status === 'loading') return 'loading';
  if (session.status === 'signedOut') return 'signedOut';
  return premium.status === 'ready' && premium.data ? 'open' : 'locked';
}
