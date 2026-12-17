import { FORGET_OWNER_SQL } from './phone-owner';
import type { SqlDatabase } from './sql-database';
import { withWriteTransaction } from './write-transaction';

/**
 * Forgets that this phone ever synced: no event counts as uploaded and no account is remembered as downloaded from. What
 * the learner studied stays. Used after an account is deleted and the learner keeps their progress as a guest, so that the
 * events upload to the next account they sign in with instead of being treated as already on a server that no longer has
 * them.
 */
export function forgetAccountSync(db: SqlDatabase): Promise<void> {
  return withWriteTransaction(db, async () => {
    await db.execAsync(`
      ${FORGET_OWNER_SQL}
      DELETE FROM terms_acceptances;
      DELETE FROM local_settings WHERE key = 'premium_until';
      DELETE FROM event_uploads;
      DELETE FROM download_cursors;
      UPDATE placements SET uploaded_at = NULL;
      UPDATE study_sessions SET uploaded_at = NULL;
      UPDATE part_unlocks SET uploaded_at = NULL;
      UPDATE decks SET dirty = 1;
      UPDATE deck_cards SET dirty = 1;
      UPDATE deck_images SET uploaded_at = NULL;
      UPDATE deck_review_events SET uploaded_at = NULL;
    `);
  });
}

/**
 * Erases everything the learner did on this phone: every review event, card, finished session, placement and opened part,
 * their own decks, the name, avatar and photo they chose, the account's Premium date, what Misiones last showed, the terms they accepted and the sync marks. Words and
 * packs stay (they are content), and so does the device id. `keepTermsOf` spares the acceptances of the account that is
 * about to use the phone.
 *
 * This is the one place the app deletes review events, finished sessions and opened parts, and only when the learner asks
 * for it: deleting their account and choosing to erase this phone too, signing out, or starting another account on it. The append-only triggers are dropped and put back in the same
 * transaction, so a failure leaves everything as it was, and nothing else can delete a row. The trigger texts must stay the
 * same as in migrations 1, 12, 14, 15 and 26; a test proves deleting is blocked again afterwards.
 */
export function erasePhoneProgress(db: SqlDatabase, keepTermsOf: string | null = null): Promise<void> {
  return withWriteTransaction(db, async () => {
    await db.runAsync('DELETE FROM terms_acceptances WHERE user_id IS NOT ?', [keepTermsOf]);
    await db.execAsync(`
      DROP TRIGGER review_events_no_delete;
      ${FORGET_OWNER_SQL}
      DELETE FROM event_uploads;
      DELETE FROM download_cursors;
      DELETE FROM cards;
      DELETE FROM review_events;
      DELETE FROM placements;
      DROP TRIGGER deck_review_events_no_delete;
      DELETE FROM deck_review_events;
      CREATE TRIGGER deck_review_events_no_delete BEFORE DELETE ON deck_review_events
      BEGIN SELECT RAISE(ABORT, 'deck_review_events is append-only'); END;
      DELETE FROM deck_cards;
      DELETE FROM deck_images;
      DELETE FROM decks;
      DELETE FROM local_settings WHERE key IN ('profile_name', 'profile_avatar', 'profile_photo', 'quests_seen', 'premium_until');
      DROP TRIGGER part_unlocks_no_delete;
      DELETE FROM part_unlocks;
      CREATE TRIGGER part_unlocks_no_delete BEFORE DELETE ON part_unlocks
      BEGIN SELECT RAISE(ABORT, 'part_unlocks is append-only'); END;
      DROP TRIGGER study_sessions_no_delete;
      DELETE FROM study_sessions;
      CREATE TRIGGER study_sessions_no_delete BEFORE DELETE ON study_sessions
      BEGIN SELECT RAISE(ABORT, 'study_sessions is append-only'); END;
      CREATE TRIGGER review_events_no_delete BEFORE DELETE ON review_events
      BEGIN SELECT RAISE(ABORT, 'review_events is append-only'); END;
    `);
  });
}
