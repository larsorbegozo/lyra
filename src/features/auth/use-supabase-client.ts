import { useMemo } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

import { getSupabase } from '@/data/supabase';

/** The Supabase client, or null when the app was built without its settings (study works fine without it). */
export function useSupabaseClient(): SupabaseClient | null {
  return useMemo(() => {
    try {
      return getSupabase();
    } catch (error) {
      console.error('Supabase is unavailable.', error);
      return null;
    }
  }, []);
}
