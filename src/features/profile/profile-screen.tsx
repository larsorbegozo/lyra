import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/ui/button';
import { ScreenHeader } from '@/ui/screen-header';
import { screenGutter, space, useTheme } from '@/ui/theme';

const LINKS = [
  { label: 'profile.stats', href: '/stats' },
  { label: 'profile.account', href: '/account' },
  { label: 'profile.settings', href: '/settings' },
] as const;

/** Perfil (design/DESIGN.md §13), from the avatar on Inicio: the way to what is about the learner, not the words. */
export function ProfileScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader title={t('profile.title')} closeLabel={t('profile.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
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
});
