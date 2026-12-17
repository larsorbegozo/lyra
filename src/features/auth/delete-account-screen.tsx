import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { erasePhoneProgress, forgetAccountSync } from '@/data/erase-progress';
import { exclusively } from '@/features/sync/exclusively';
import { requestReminders } from '@/features/reminders/request-reminders';
import type { SqlDatabase } from '@/data/sql-database';
import { removeDeckImages } from '@/data/supabase-deck-images';
import { removeProfilePhoto } from '@/data/supabase-profile-photos';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { Card } from '@/ui/card';
import { CodeField } from '@/ui/code-field';
import { FilterChips } from '@/ui/filter-chips';
import { ProfilePage } from '@/ui/profile-page';
import { screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { CODE_LENGTH, callAccountDeletion, sendDeletionCode, signOut, verifyCode } from './auth-api';
import type { AuthFailure, DeleteAccountClient } from './auth-api';
import { useAuthRequest, useFailureText } from './use-auth-request';
import { useAuthSession } from './use-auth-session';
import { useSupabaseClient } from './use-supabase-client';

/** What happens to the answers and cards on this phone when the account is deleted. */
type PhoneChoice = 'keep' | 'erase';

type Step = 'choose' | 'code' | 'done';

/**
 * The deletion flow for a given client and database. Separate from the screen so tests can pass fakes. It never deletes
 * anything before the learner has typed a fresh emailed code: the server asks for one too, so a phone left unlocked is not
 * enough to delete an account.
 */
export function DeleteAccountView({
  client,
  db,
  onFinished,
}: {
  client: DeleteAccountClient;
  db: SqlDatabase;
  onFinished: () => void;
}) {
  const { t } = useTranslation();
  const session = useAuthSession(client.auth);
  const [step, setStep] = useState<Step>('choose');
  const [phoneChoice, setPhoneChoice] = useState<PhoneChoice>('keep');
  const [code, setCode] = useState('');
  const { failure, setFailure, busy, run } = useAuthRequest();
  const failureText = useFailureText();
  // Once the server has deleted the account there is nothing to confirm again: a retry only finishes this phone.
  const serverDone = useRef(false);
  // The code works once: after it checked out, a retry (the photo could not be removed) must not ask for it again.
  const confirmedUser = useRef<string | null>(null);

  function afterRefusal(failure: AuthFailure): AuthFailure {
    // The code is no longer good enough, so the next try has to check a new one.
    if (failure === 'wrong-code') {
      confirmedUser.current = null;
      setCode('');
    }
    return failure;
  }

  // Recorded before the code is sent: the server only accepts a code that came after it.
  const askForCode = async (email: string) =>
    (await callAccountDeletion(client, 'request_account_deletion')) ?? sendDeletionCode(client.auth, email);

  async function deleteEverything(email: string, digits: string): Promise<AuthFailure | null> {
    if (!serverDone.current) {
      if (confirmedUser.current === null) {
        const checked = await verifyCode(client.auth, email, digits);
        if (checked.failure !== null) {
          setCode('');
          return checked.failure;
        }
        confirmedUser.current = checked.userId;
      }
      // Asked first, so a deletion the server would refuse does not cost the learner their photo.
      const refused = await callAccountDeletion(client, 'check_account_deletion');
      if (refused !== null) return afterRefusal(refused);
      // The photo and the cards' pictures are files the account's deletion cannot remove, so they go first; if that
      // fails, pressing again retries.
      try {
        await removeProfilePhoto(client, confirmedUser.current);
        await removeDeckImages(client, confirmedUser.current);
      } catch (error) {
        console.warn('The photos could not be removed, so the account was not deleted.', error);
        return 'unknown';
      }
      const deleted = await callAccountDeletion(client, 'delete_my_account');
      if (deleted !== null) return afterRefusal(deleted);
      serverDone.current = true;
    }
    try {
      // Signed out before any sync gets a turn, or one would claim the clean phone for the account that is gone.
      await exclusively(async () => {
        await (phoneChoice === 'erase' ? erasePhoneProgress(db) : forgetAccountSync(db));
        await signOut(client.auth);
      });
      requestReminders();
    } catch (error) {
      console.error('This phone could not be cleaned after deleting the account.', error);
      return 'unknown';
    }
    return null;
  }

  if (step === 'done') {
    return (
      <View style={styles.section}>
        <ThemedText variant="title" accessibilityRole="header">
          {t('deleteAccount.doneTitle')}
        </ThemedText>
        <ThemedText variant="body" accessibilityLiveRegion="polite">
          {t(phoneChoice === 'erase' ? 'deleteAccount.doneErase' : 'deleteAccount.doneKeep')}
        </ThemedText>
        <Button variant="primary" label={t('deleteAccount.done')} onPress={onFinished} />
      </View>
    );
  }

  if (session.status === 'loading') {
    return (
      <ThemedText variant="body" color="textMuted">
        {t('deleteAccount.loading')}
      </ThemedText>
    );
  }
  if (session.status === 'signedOut') {
    return (
      <View style={styles.section}>
        <ThemedText variant="body">{t('deleteAccount.signedOut')}</ThemedText>
        <Button variant="secondary" label={t('deleteAccount.done')} onPress={onFinished} />
      </View>
    );
  }

  const { email } = session;
  const error = failure === null ? undefined : failureText(failure);

  if (step === 'choose') {
    return (
      <View style={styles.section}>
        <ThemedText variant="body">{t('deleteAccount.warning')}</ThemedText>
        <ThemedText variant="title" accessibilityRole="header">
          {t('deleteAccount.phoneQuestion')}
        </ThemedText>
        <FilterChips
          accessibilityLabel={t('deleteAccount.phoneChoice')}
          value={phoneChoice}
          onChange={setPhoneChoice}
          options={[
            { value: 'keep', label: t('deleteAccount.keep') },
            { value: 'erase', label: t('deleteAccount.erase') },
          ]}
        />
        <ThemedText variant="body" color="textMuted">
          {t(phoneChoice === 'erase' ? 'deleteAccount.eraseNote' : 'deleteAccount.keepNote')}
        </ThemedText>
        {error !== undefined && (
          <ThemedText variant="caption" color="wrong" accessibilityLiveRegion="polite">
            {error}
          </ThemedText>
        )}
        <Button
          variant="primary"
          label={busy ? t('deleteAccount.sending') : t('deleteAccount.sendCode')}
          onPress={() =>
            void run(
              () => askForCode(email),
              () => setStep('code'),
            )
          }
        />
        <Button variant="ghost" label={t('deleteAccount.cancel')} onPress={onFinished} />
      </View>
    );
  }

  // The last digit does not send the code here: deleting an account waits for an explicit tap.
  const confirm = () => {
    if (!serverDone.current && code.length < CODE_LENGTH) setFailure('short-code');
    else
      void run(
        () => deleteEverything(email, code),
        () => setStep('done'),
      );
  };
  return (
    <View style={styles.section}>
      <ThemedText variant="title" accessibilityRole="header">
        {t('deleteAccount.codeTitle')}
      </ThemedText>
      <ThemedText variant="body" color="textMuted">
        {t('deleteAccount.codeIntro', { email, length: CODE_LENGTH })}
      </ThemedText>
      <CodeField
        label={t('deleteAccount.codeLabel')}
        value={code}
        onChangeText={(digits) => {
          setCode(digits);
          setFailure(null);
        }}
        length={CODE_LENGTH}
        error={error}
        autoFocus
      />
      <Button
        variant="danger"
        label={busy ? t('deleteAccount.deleting') : t('deleteAccount.confirm')}
        onPress={confirm}
      />
      <Button variant="ghost" label={t('deleteAccount.cancel')} onPress={onFinished} />
    </View>
  );
}

/** Delete account (design/DESIGN.md §14), reached from Cuenta while signed in. */
export function DeleteAccountScreen() {
  const { t } = useTranslation();
  const client = useSupabaseClient();
  const { db } = useDatabase();
  return (
    <ProfilePage
      title={t('deleteAccount.title')}
      closeLabel={t('deleteAccount.close')}
      onClose={() => router.back()}
      contentStyle={styles.body}
    >
      <Card>
        {client === null ? (
          <ThemedText variant="body" color="textMuted">
            {t('account.unavailable')}
          </ThemedText>
        ) : (
          <DeleteAccountView client={client} db={db} onFinished={() => router.back()} />
        )}
      </Card>
    </ProfilePage>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: screenGutter, paddingTop: space.s4 },
  section: { gap: space.s4 },
});
