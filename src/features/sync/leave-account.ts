import type { SupabaseClient } from '@supabase/supabase-js';

import { erasePhoneProgress } from '@/data/erase-progress';
import { hasUnsavedProgress } from '@/data/phone-owner';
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
  { discardUnsaved }: { discardUnsaved: boolean },
  createPass: typeof createSyncPass = createSyncPass,
): Promise<SignOutResult> {
  return exclusively(async () => {
    const userId = (await client.auth.getSession()).data.session?.user.id;
    if (userId === undefined) return 'signed-out';
    let owns = true;
    if (!discardUnsaved) {
      try {
        owns = await createPass(client, db, userId)();
      } catch (error) {
        console.warn('Not signing out: the progress could not be saved first.', error);
        return 'not-saved';
      }
      if (owns && (await hasUnsavedProgress(db, userId))) return 'not-saved';
    }
    // Signed out before erasing: if signing out fails, nothing has been removed yet.
    const failure = await signOut(client.auth);
    if (failure !== null) return failure;
    if (owns) await erase(db, null);
    return 'signed-out';
  });
}

/** The learner signed in on a phone with another account's progress and chose to start theirs on it. */
export async function takeOverPhone(db: SqlDatabase, userId: string): Promise<void> {
  await exclusively(() => erase(db, userId));
  requestSync();
}
