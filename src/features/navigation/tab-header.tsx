import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToday } from '@/features/home/use-today';
import { LanguageSwitch, useCurrentLanguage } from '@/features/languages/language-switch';
import { Avatar } from '@/features/profile/avatar';
import { useAvatarLook, useProfile } from '@/features/profile/use-profile';
import { useDatabase } from '@/features/startup/database-provider';
import { APP_NAME } from '@/ui/brand';
import { ArtBackdrop } from '@/ui/art-backdrop';
import { homeArt } from '@/ui/home-art';
import { PressDown } from '@/ui/press-down';
import { StreakChip } from '@/ui/streak-chip';
import { TAB_HEADER_ROW } from '@/ui/tab-header-layout';
import { screenGutter, space, useTheme } from '@/ui/theme';

/** The avatar inside its pixel rim, on the pack's grid. */
const AVATAR = 52;

/**
 * The top of the five tabs (design/DESIGN.md §14, Pixel-art Inicio): the learner's avatar (Perfil), their name with the
 * language menu behind it, the streak and the gear. It floats over the tab screens and stays still while they slide.
 * There is no balance, and the gear opens Perfil until Ajustes has its own screen.
 */
export function TabHeader() {
  const { t, i18n } = useTranslation();
  const { size } = useTheme();
  const { avatarRim, settings, settingsWell } = homeArt;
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
        surfaceStyle={() => [styles.avatar, { width: avatarRim.width, height: avatarRim.height }]}
      >
        <Avatar look={avatar} size={AVATAR} />
        <Image source={avatarRim.source} style={[styles.rim, { width: avatarRim.width, height: avatarRim.height }]} />
      </PressDown>
      <View style={styles.name}>
        <LanguageSwitch loaded={language} name={name} />
      </View>
      {streak !== null && (
        <StreakChip
          count={number.format(streak.days)}
          lit={streak.countsToday}
          accessibilityLabel={t(streak.countsToday ? 'home.streakCounted' : 'home.streakPending', { count: streak.days })}
          onPress={() => router.push('/stats')}
        />
      )}
      <PressDown
        onPress={() => router.push('/profile')}
        accessibilityRole="button"
        accessibilityLabel={t('home.settings')}
        surfaceStyle={() => [styles.gear, { minWidth: size.touchMin, minHeight: size.touchMin }]}
      >
        <ArtBackdrop source={settingsWell.source} style={{ width: settingsWell.width, height: settingsWell.height }} contentStyle={styles.gear}>
          <Image source={settings.source} style={{ width: settings.width, height: settings.height }} />
        </ArtBackdrop>
      </PressDown>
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
  avatar: { alignItems: 'center', justifyContent: 'center' },
  rim: { position: 'absolute' },
  name: { flex: 1, alignItems: 'flex-start' },
  gear: { alignItems: 'center', justifyContent: 'center' },
});
