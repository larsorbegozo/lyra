import type { SupabaseClient } from '@supabase/supabase-js';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { AccountPanel } from '@/features/auth/account-screen';
import { SignInScene } from '@/features/auth/sign-in-scene';
import { useAuthSession } from '@/features/auth/use-auth-session';
import { Button } from '@/ui/button';
import { duration } from '@/ui/theme';

const enter = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

interface SaveProgressProps {
  client: SupabaseClient;
  onLeave: () => void;
}

/**
 * The end of onboarding: the offer of an account ("Guardar mi progreso"), which can always be skipped. It is the same
 * card as in Cuenta, terms checkbox included. What was studied as a guest uploads once someone signs in.
 */
export function SaveProgress({ client, onLeave }: SaveProgressProps) {
  const { t } = useTranslation();
  const signedIn = useAuthSession(client.auth).status === 'signedIn';
  return (
    <Animated.View entering={enter} style={styles.screen}>
      <SignInScene>
        <AccountPanel title={t('account.emailTitle')} />
        <View style={styles.leave}>
          <Button
            variant={signedIn ? 'primary' : 'ghost'}
            label={signedIn ? t('onboarding.done') : t('onboarding.notNow')}
            onPress={onLeave}
          />
        </View>
      </SignInScene>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Stays at the bottom while the form leaves room.
  leave: { flexGrow: 1, justifyContent: 'flex-end' },
});
