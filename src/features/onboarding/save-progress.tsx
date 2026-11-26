import type { SupabaseClient } from '@supabase/supabase-js';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccountPanel } from '@/features/auth/account-screen';
import { useAuthSession } from '@/features/auth/use-auth-session';
import { Button } from '@/ui/button';
import { duration, screenGutter, space, useTheme } from '@/ui/theme';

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
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const signedIn = useAuthSession(client.auth).status === 'signedIn';
  return (
    <Animated.View entering={enter} style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.s6, paddingBottom: insets.bottom + space.s4 },
        ]}
      >
        <AccountPanel />
        <View style={styles.leave}>
          <Button
            variant={signedIn ? 'primary' : 'ghost'}
            label={signedIn ? t('onboarding.done') : t('onboarding.notNow')}
            onPress={onLeave}
          />
        </View>
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: space.s6, paddingHorizontal: screenGutter },
  // Stays at the bottom while the card leaves room.
  leave: { flexGrow: 1, justifyContent: 'flex-end' },
});
