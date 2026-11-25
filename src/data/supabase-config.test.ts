import { parseSupabaseConfig } from './supabase-config';

const URL = 'https://abc.supabase.co';
const KEY = 'sb_publishable_example';

function legacyKey(role: string): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '');
  return `${encode({ alg: 'HS256' })}.${encode({ role })}.signature`;
}

describe('parseSupabaseConfig', () => {
  it('accepts the project URL and a publishable key', () => {
    expect(parseSupabaseConfig(URL, KEY)).toEqual({ url: URL, publishableKey: KEY });
  });

  it('keeps only the origin of the URL', () => {
    expect(parseSupabaseConfig(`${URL}/rest/v1/`, KEY).url).toBe(URL);
  });

  it('asks for both values', () => {
    expect(() => parseSupabaseConfig(undefined, KEY)).toThrow('not configured');
    expect(() => parseSupabaseConfig(URL, '')).toThrow('not configured');
  });

  it('refuses a URL that is not https', () => {
    expect(() => parseSupabaseConfig('http://abc.supabase.co', KEY)).toThrow('https');
    expect(() => parseSupabaseConfig('not a url', KEY)).toThrow('valid URL');
  });

  it('refuses secret keys, new and legacy', () => {
    expect(() => parseSupabaseConfig(URL, 'sb_secret_example')).toThrow('publishable');
    expect(() => parseSupabaseConfig(URL, legacyKey('service_role'))).toThrow('publishable');
  });

  it('accepts a legacy anon key', () => {
    const anon = legacyKey('anon');
    expect(parseSupabaseConfig(URL, anon).publishableKey).toBe(anon);
  });
});
