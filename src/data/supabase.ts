// The one Supabase client. The session lives in expo-sqlite's localStorage, so a signed-in learner stays signed in
// across restarts and the client never needs a native storage module.
import 'expo-sqlite/localStorage/install';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { parseSupabaseConfig } from './supabase-config';

let client: SupabaseClient | undefined;

/** Created on first use, so study works fully offline and a missing configuration only matters when sync is asked for. */
export function getSupabase(): SupabaseClient {
  if (!client) {
    // Expo only inlines EXPO_PUBLIC_* variables written out in full like this.
    const config = parseSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_KEY);
    client = createClient(config.url, config.publishableKey, {
      auth: { storage: localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    });
  }
  return client;
}
