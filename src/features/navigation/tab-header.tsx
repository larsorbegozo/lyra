import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToday } from '@/features/home/use-today';
import { LanguageSwitch, useCurrentLanguage } from '@/features/languages/language-switch';
import { Avatar } from '@/features/profile/avatar';
import { useAvatarLook, useProfile } from '@/features/profile/use-profile';
import { useDatabase } from '@/features/startup/database-provider';
import { APP_NAME } from '@/ui/brand';
import { PressDown } from '@/ui/press-down';
import { StreakChip } from '@/ui/streak-chip';
import { TAB_HEADER_ROW } from '@/ui/tab-header-layout';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/**
 * The top of the five tabs (design/REDESIGN-2026-12.md): the learner's avatar and name (Perfil), the language being
 * studied, and the streak. It floats over the tab screens and stays still while they slide. The mockup's balance and
 * gear are not here: there is no balance yet, and Ajustes still lives inside Perfil.
 */
export function TabHeader() {
  const { t, i18n } = useTranslation();
  const { size } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const profile = useProfile(db);
  const avatar = useAvatarLook(profile);
  const language = useCurrentLanguage(db);
  const today = useToday(db);
  const streak = today.status === 'ready' ? today.data.streak : null;
  const name = profile.status === 'ready' && profile.data.name !== '' ? profile.data.name : APP_NAME;
  const number = new Intl.NumberFormat(i18n.language);

  return (
    <View style={[styles.header, { paddingTop: insets.top, height: insets.top + TAB_HEADER_ROW }]}>
      <PressDown
        onPress={() => router.push('/profile')}
        accessibilityRole="button"
        accessibilityLabel={t('home.profile')}
        style={styles.who}
        surfaceStyle={() => [styles.whoRow, { minHeight: size.touchMin }]}
      >
        <Avatar look={avatar} size={size.avatarSm} />
        <ThemedText variant="label" numberOfLines={1} style={styles.name}>
          {name}
        </ThemedText>
      </PressDown>
      <LanguageSwitch loaded={language} />
      {streak !== null && (
        <StreakChip
          count={number.format(streak.days)}
          lit={streak.countsToday}
          accessibilityLabel={t(streak.countsToday ? 'home.streakCounted' : 'home.streakPending', { count: streak.days })}
          onPress={() => router.push('/stats')}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s2,
    paddingHorizontal: screenGutter,
  },
  who: { flex: 1 },
  whoRow: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  name: { flexShrink: 1 },
});
