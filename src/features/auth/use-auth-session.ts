import { useEffect, useState } from 'react';

import type { AuthClient } from './auth-api';

export type AuthSession = { status: 'loading' } | { status: 'signedOut' } | { status: 'signedIn'; email: string; userId: string };

/**
 * Who is signed in on this phone. The session is read from storage, so it is known offline. Supabase reports the stored
 * session as soon as the client starts, then every sign-in and sign-out.
 */
export function useAuthSession(auth: Pick<AuthClient, 'onAuthStateChange'> | null): AuthSession {
  const [session, setSession] = useState<AuthSession>({ status: 'loading' });
  useEffect(() => {
    if (auth === null) return;
    const { data } = auth.onAuthStateChange((_event, next) => {
      const email = next?.user.email;
      setSession(next && email ? { status: 'signedIn', email, userId: next.user.id } : { status: 'signedOut' });
    });
    return () => data.subscription.unsubscribe();
  }, [auth]);
  // The app was built without Supabase: nobody can be signed in.
  return auth === null ? { status: 'signedOut' } : session;
}
