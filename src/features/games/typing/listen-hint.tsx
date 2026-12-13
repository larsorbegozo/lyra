import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** "Escuchar" as a typing game's hint: the round audio button with its word beside it, one thing to tap. */
export function ListenHint({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const disc = { width: theme.size.touchMin, height: theme.size.touchMin, borderRadius: theme.radius.pill };
  return (
    <PressDown
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('typing.listen')}
      accessibilityHint={t('typing.listenHint')}
      surfaceStyle={() => styles.row}
    >
      <View style={[styles.disc, disc, theme.raised?.selected]}>
        <Icon name="speaker" color={theme.colors.headword} filled />
      </View>
      <ThemedText variant="bodyStrong" color="headword">
        {t('typing.listen')}
      </ThemedText>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  disc: { alignItems: 'center', justifyContent: 'center' },
});
