export interface SupabaseConfig {
  url: string;
  publishableKey: string;
}

/**
 * Reads and checks the two public values the app needs to reach Supabase. Only the project URL and the publishable
 * key may be in the app bundle (CLAUDE.md, Server and security); anything else, including a legacy `service_role`
 * key, is refused.
 */
export function parseSupabaseConfig(url: string | undefined, publishableKey: string | undefined): SupabaseConfig {
  if (!url || !publishableKey) {
    throw new Error('Supabase is not configured. Copy .env.example to .env.local and fill in both values.');
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('EXPO_PUBLIC_SUPABASE_URL is not a valid URL.');
  }
  if (parsed.protocol !== 'https:') throw new Error('EXPO_PUBLIC_SUPABASE_URL must start with https://.');
  if (publishableKey.startsWith('sb_secret_') || looksLikeServiceRoleKey(publishableKey)) {
    throw new Error('EXPO_PUBLIC_SUPABASE_KEY must be the publishable key, never a secret or service_role key.');
  }
  return { url: parsed.origin, publishableKey };
}

// Legacy keys are JWTs; a service_role one carries `"role":"service_role"` in its payload.
function looksLikeServiceRoleKey(key: string): boolean {
  const payload = key.split('.')[1];
  if (!payload) return false;
  try {
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return json.includes('service_role');
  } catch {
    return false;
  }
}
