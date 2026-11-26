import { newId } from './new-id';
import type { SqlDatabase } from './sql-database';

/** One time an account accepted the terms and privacy notice on this phone. */
export interface TermsAcceptance {
  id: string;
  userId: string;
  termsVersion: string;
  acceptedAt: string;
}

/** Hands acceptances to the server and resolves once the server has them. Rejects when it could not. */
export type SendTerms = (acceptances: readonly TermsAcceptance[]) => Promise<void>;

/** Remembers that this account accepted this version, to be sent to the server by the next sync. */
export async function recordTermsAcceptance(db: SqlDatabase, userId: string, termsVersion: string, now: Date): Promise<void> {
  await db.runAsync('INSERT INTO terms_acceptances (id, user_id, terms_version, accepted_at) VALUES (?, ?, ?, ?)', [
    await newId(db, now),
    userId,
    termsVersion,
    now.toISOString(),
  ]);
}

/**
 * Sends the account's acceptances the server has not received, then marks them as sent. Another account's rows are left
 * alone. If the request fails they stay waiting and the error is thrown; sending one twice is harmless because the server
 * ignores an id it already has.
 */
export async function uploadPendingTerms(db: SqlDatabase, userId: string, send: SendTerms, now: () => Date): Promise<void> {
  const pending = await db.getAllAsync<{ id: string; terms_version: string; accepted_at: string }>(
    `SELECT id, terms_version, accepted_at FROM terms_acceptances
     WHERE user_id = ? AND uploaded_at IS NULL ORDER BY accepted_at, id`,
    [userId],
  );
  if (pending.length === 0) return;
  await send(pending.map((row) => ({ id: row.id, userId, termsVersion: row.terms_version, acceptedAt: row.accepted_at })));
  const uploadedAt = now().toISOString();
  for (const { id } of pending) {
    await db.runAsync('UPDATE terms_acceptances SET uploaded_at = ? WHERE id = ?', [uploadedAt, id]);
  }
}
