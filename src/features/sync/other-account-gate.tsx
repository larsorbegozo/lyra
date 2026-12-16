import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { signOut } from '@/features/auth/auth-api';
import { useAuthSession } from '@/features/auth/use-auth-session';
import { useSupabaseClient } from '@/features/auth/use-supabase-client';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { useOtherAccountFound } from './other-account';
import { takeOverPhone } from './leave-account';

/** Asks what to do when someone signs in on a phone that still holds another account's progress. */
export function OtherAccountView({ onTakeOver, onSignOut }: { onTakeOver: () => Promise<void>; onSignOut: () => Promise<boolean> }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function run(task: () => Promise<boolean>) {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const done = await task().catch((error: unknown) => {
      console.error('The phone could not change accounts.', error);
      return false;
    });
    setFailed(!done);
    setBusy(false);
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.page}>
      <View style={styles.text}>
        <ThemedText variant="title" accessibilityRole="header" style={styles.centered}>
          {t('otherAccount.title')}
        </ThemedText>
        <ThemedText variant="body" color="textMuted" style={styles.centered}>
          {t(confirming ? 'otherAccount.confirmBody' : 'otherAccount.body')}
        </ThemedText>
      </View>
      {failed && (
        <ThemedText variant="caption" color="wrong" accessibilityLiveRegion="polite" style={styles.centered}>
          {t('account.errors.unknown')}
        </ThemedText>
      )}
      <View style={styles.actions}>
        {confirming ? (
          <>
            <Button variant="primary" label={t('otherAccount.cancel')} onPress={() => setConfirming(false)} />
            <Button variant="secondary" label={t('otherAccount.confirm')} onPress={() => void run(() => onTakeOver().then(() => true))} />
          </>
        ) : (
          <>
            <Button variant="primary" label={t('account.signOut')} onPress={() => void run(onSignOut)} />
            <Button variant="secondary" label={t('otherAccount.takeOver')} onPress={() => setConfirming(true)} />
          </>
        )}
      </View>
    </ScrollView>
  );
}

/** Mounted once, below the database. Covers the app while `OtherAccountView` has a question to ask. */
export function OtherAccountGate() {
  const client = useSupabaseClient();
  const session = useAuthSession(client?.auth ?? null);
  const found = useOtherAccountFound();
  const { db } = useDatabase();
  if (client === null || session.status !== 'signedIn' || found !== session.userId) return null;
  return (
    <Modal visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => undefined}>
      <OtherAccountView
        key={session.userId}
        onTakeOver={() => takeOverPhone(db, session.userId)}
        onSignOut={async () => (await signOut(client.auth)) === null}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', gap: space.s8, paddingHorizontal: screenGutter, paddingVertical: space.s8 },
  text: { gap: space.s3 },
  actions: { gap: space.s3 },
  centered: { textAlign: 'center' },
});
