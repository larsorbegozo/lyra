import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { FitText } from '@/ui/fit-text';
import { PressDown } from '@/ui/press-down';
import { ScreenHeader } from '@/ui/screen-header';
import { screenGutter, space, useTheme } from '@/ui/theme';

import { Avatar } from './avatar';
import { useAvatarDrawing, useProfile } from './use-profile';

const LINKS = [
  { label: 'profile.stats', href: '/stats' },
  { label: 'profile.account', href: '/account' },
  { label: 'profile.settings', href: '/settings' },
] as const;

/** Perfil (design/DESIGN.md §13), from the avatar on Inicio: the way to what is about the learner, not the words. */
export function ProfileScreen() {
  const { t } = useTranslation();
  const { colors, size } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const profile = useProfile(db);
  const drawing = useAvatarDrawing(profile);
  const name = profile.status === 'ready' ? profile.data.name : '';
  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader title={t('profile.title')} closeLabel={t('profile.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        {/* The avatar and the name open the sheet that edits them (design/DESIGN.md §14 Profile). */}
        <PressDown
          onPress={() => router.push('/edit-profile')}
          accessibilityRole="button"
          accessibilityLabel={t('profile.edit')}
          style={styles.who}
          surfaceStyle={() => [styles.whoSurface, { minHeight: size.touchMin }]}
        >
          <Avatar drawing={drawing} size={size.avatarLg} ring />
          <FitText variant="title">
            {name === '' ? t('profile.noName') : name}
          </FitText>
        </PressDown>
        {LINKS.map(({ label, href }) => (
          <Button key={href} variant="secondary" label={t(label)} onPress={() => router.push(href)} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s3, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  who: { alignSelf: 'center', marginBottom: space.s3 },
  whoSurface: { alignItems: 'center', gap: space.s3, padding: space.s2 },
});
