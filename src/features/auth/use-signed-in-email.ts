import { useAuthSession } from './use-auth-session';
import { useSupabaseClient } from './use-supabase-client';

/** The address of whoever is signed in on this phone, or null when nobody is (or sign-in is not available). */
export function useSignedInEmail(): string | null {
  const client = useSupabaseClient();
  const session = useAuthSession(client?.auth ?? null);
  return session.status === 'signedIn' ? session.email : null;
}
