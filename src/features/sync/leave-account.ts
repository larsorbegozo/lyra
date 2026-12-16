import type { SupabaseClient } from '@supabase/supabase-js';

import { erasePhoneProgress } from '@/data/erase-progress';
import { claimPhone, hasUnsavedProgress } from '@/data/phone-owner';
import type { SqlDatabase } from '@/data/sql-database';
import { signOut } from '@/features/auth/auth-api';
import type { AuthFailure } from '@/features/auth/auth-api';
import { requestReminders } from '@/features/reminders/request-reminders';

import { exclusively } from './exclusively';
import { createSyncPass } from './sync-pass';
import { notifySyncFinished, requestSync } from './syncer';

export type SignOutResult = 'signed-out' | 'not-saved' | AuthFailure;

async function erase(db: SqlDatabase, keepTermsOf: string | null): Promise<void> {
  await erasePhoneProgress(db, keepTermsOf);
  requestReminders();
  // Screens read the phone again, now empty.
  notifySyncFinished();
}

/**
 * Signs out and takes the account's progress off this phone, so the next account starts clean. Everything is sent to the
 * server first; if that cannot be done the learner stays signed in and nothing is removed (`not-saved`), unless they chose
 * to lose it (`discardUnsaved`). A phone that belongs to another account is left as it is.
 */
export function leaveAccount(
  client: SupabaseClient,
  db: SqlDatabase,
  userId: string,
  { discardUnsaved }: { discardUnsaved: boolean },
  createPass: typeof createSyncPass = createSyncPass,
): Promise<SignOutResult> {
  return exclusively(async () => {
    const owns = await claimPhone(db, userId, new Date());
    if (owns && !discardUnsaved) {
      try {
        await createPass(client, db, userId)();
      } catch (error) {
        console.warn('Not signing out: the progress could not be saved first.', error);
        return 'not-saved';
      }
      if (await hasUnsavedProgress(db, userId)) return 'not-saved';
    }
    // Signed out before erasing, so a session that stays keeps its progress. Offline, Supabase removes the session and
    // still reports that it could not tell the server: what counts is whether the session is gone.
    const failure = await signOut(client.auth);
    if (failure !== null && (await client.auth.getSession()).data.session !== null) return failure;
    // Asked again: the app stays usable while signing out, and what was answered meanwhile waits here for this account.
    if (owns && (discardUnsaved || !(await hasUnsavedProgress(db, userId)))) await erase(db, null);
    return 'signed-out';
  });
}

/** The learner signed in on a phone with another account's progress and chose to start theirs on it. */
export async function takeOverPhone(db: SqlDatabase, userId: string): Promise<void> {
  await exclusively(async () => {
    if (!(await claimPhone(db, userId, new Date()))) await erase(db, userId);
  });
  requestSync();
}
