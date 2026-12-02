import type { FetchProfile, SendProfile } from './profile-sync';

/** The part of the Supabase client that the profile uses. The real client fits; tests pass a fake. */
export interface ProfilesClient {
  from(table: 'profiles'): {
    upsert(
      row: { user_id: string; display_name: string; avatar: string; updated_at: string },
      options: { onConflict: 'user_id' },
    ): PromiseLike<{ error: { message: string } | null }>;
    select(columns: string): {
      maybeSingle(): PromiseLike<{ data: unknown | null; error: { message: string } | null }>;
    };
  };
}

/**
 * Sets the account's profile. The account is sent with the row, so Row Level Security refuses it if someone else has
 * signed in meanwhile instead of filing it under them.
 */
export function sendProfileToSupabase(client: ProfilesClient, userId: string): SendProfile {
  return async (profile) => {
    const { error } = await client
      .from('profiles')
      .upsert(
        { user_id: userId, display_name: profile.name, avatar: profile.avatar, updated_at: profile.chosenAt },
        { onConflict: 'user_id' },
      );
    if (error) throw new Error(`The server did not accept the profile: ${error.message}`);
  };
}

/** The account's profile. Row Level Security leaves only its own row, so there is at most one. */
export function fetchProfileFromSupabase(client: ProfilesClient): FetchProfile {
  return async () => {
    const { data, error } = await client.from('profiles').select('display_name, avatar, updated_at').maybeSingle();
    if (error) throw new Error(`The profile could not be read from the server: ${error.message}`);
    return data;
  };
}
