import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/ui/button';
import { Icon } from '@/ui/icon';
import { IconButton } from '@/ui/icon-button';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** A key waits to be used (design/DESIGN.md §9, Making keys visible). The X hides it until the next key. */
export function KeyNotice({ keys, onHide }: { keys: number; onHide: () => void }) {
  const { t } = useTranslation();
  const { colors, elevation, radius } = useTheme();
  return (
    <View style={[styles.card, elevation[1], { backgroundColor: colors.surface, borderRadius: radius.xl }]}>
      <View style={styles.title}>
        <Icon name="key" color={colors.star} />
        <ThemedText variant="heading" color="starText" style={styles.titleText}>
          {t('home.keyNoticeTitle', { count: keys })}
        </ThemedText>
        <IconButton icon="close" accessibilityLabel={t('home.keyNoticeHide')} onPress={onHide} />
      </View>
      <ThemedText variant="body" color="textMuted">
        {t('home.keyNotice')}
      </ThemedText>
      <Button variant="secondary" label={t('home.keyNoticeOpen')} onPress={() => router.push('/keys')} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.s3, padding: space.s6 },
  title: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  titleText: { flex: 1 },
});
