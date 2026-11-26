import type { SendTerms } from './terms-acceptance';

/** The part of the Supabase client that sending acceptances uses. The real client fits; tests pass a fake. */
export interface TermsClient {
  from(table: 'terms_acceptances'): {
    upsert(
      rows: { id: string; user_id: string; terms_version: string; accepted_at: string }[],
      options: { onConflict: 'id'; ignoreDuplicates: true },
    ): PromiseLike<{ error: { message: string } | null }>;
  };
}

/**
 * Adds acceptances to `terms_acceptances`; an id the server already has is ignored. The account is sent with each row, so
 * Row Level Security refuses it if someone else has signed in meanwhile instead of filing it under them.
 */
export function sendTermsToSupabase(client: TermsClient): SendTerms {
  return async (acceptances) => {
    const { error } = await client.from('terms_acceptances').upsert(
      acceptances.map((a) => ({ id: a.id, user_id: a.userId, terms_version: a.termsVersion, accepted_at: a.acceptedAt })),
      { onConflict: 'id', ignoreDuplicates: true },
    );
    if (error) throw new Error(`The server did not accept the terms acceptance: ${error.message}`);
  };
}
