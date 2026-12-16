// The one Supabase client. The session lives in the system's encrypted storage (`session-storage.ts`), so a signed-in
// learner stays signed in across restarts. localStorage is only loaded to move over a session from older versions.
import 'expo-sqlite/localStorage/install';

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { createSessionStorage } from './session-storage';
import { parseSupabaseConfig } from './supabase-config';

let client: SupabaseClient | undefined;

/** Created on first use, so study works fully offline and a missing configuration only matters when sync is asked for. */
export function getSupabase(): SupabaseClient {
  if (!client) {
    // Expo only inlines EXPO_PUBLIC_* variables written out in full like this.
    const config = parseSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_KEY);
    client = createClient(config.url, config.publishableKey, {
      auth: {
        // expo-secure-store has no web implementation.
        storage: Platform.OS === 'web' ? localStorage : createSessionStorage(SecureStore, localStorage),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}
