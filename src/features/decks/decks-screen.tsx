import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { fetchPremiumUntil, hasPremium, savePremiumUntil } from '@/data/premium';
import { useAuthSession } from '@/features/auth/use-auth-session';
import { useSupabaseClient } from '@/features/auth/use-supabase-client';
import { useReloadableFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { onlyAs } from '@/features/sync/only-as';
import { Button } from '@/ui/button';
import { ProfilePage } from '@/ui/profile-page';
import { screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { decksEnabled } from './decks-enabled';

type Access = 'signedOut' | 'locked' | 'open';

/**
 * Whether Mis mazos is open for whoever uses this phone. What the phone remembers answers at once, offline too; while
 * signed in, the server is asked again each time the screen comes into view.
 */
function useAccess(): Access | 'loading' {
  const { db } = useDatabase();
  const client = useSupabaseClient();
  const session = useAuthSession(client?.auth ?? null);
  const userId = session.status === 'signedIn' ? session.userId : null;

  const load = useCallback(() => hasPremium(db, new Date()), [db]);
  const [premium, reload] = useReloadableFocusLoad(load, 'Premium');

  useFocusEffect(
    useCallback(() => {
      if (client === null || userId === null) return;
      const signedInAs = async () => (await client.auth.getSession()).data.session?.user.id ?? null;
      onlyAs(userId, signedInAs)(() => fetchPremiumUntil(client))()
        .then((until) => savePremiumUntil(db, until, new Date()))
        .then(reload, (error: unknown) => console.warn('Premium could not be refreshed.', error));
    }, [client, userId, db, reload]),
  );

  if (session.status === 'loading' || premium.status === 'loading') return 'loading';
  if (session.status === 'signedOut') return 'signedOut';
  return premium.status === 'ready' && premium.data ? 'open' : 'locked';
}

/** Mis mazos (docs/ARCHITECTURE.md): for now, only whether it is open. Decks themselves come in the next steps. */
export function DecksScreen() {
  const { t } = useTranslation();
  const access = useAccess();
  if (!decksEnabled) return <Redirect href="/" />;
  return (
    <ProfilePage title={t('decks.title')} closeLabel={t('decks.back')} onClose={() => router.back()}>
      {access !== 'loading' && (
        <View style={styles.content}>
          <ThemedText variant="title" accessibilityRole="header" style={styles.text}>
            {t(`decks.${access}.title`)}
          </ThemedText>
          <ThemedText variant="body" color="textMuted" style={styles.text}>
            {t(`decks.${access}.body`)}
          </ThemedText>
          {access === 'signedOut' && (
            <Button variant="primary" label={t('decks.signedOut.action')} onPress={() => router.push('/account')} />
          )}
        </View>
      )}
    </ProfilePage>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingTop: space.s7 },
  text: { textAlign: 'center' },
});
