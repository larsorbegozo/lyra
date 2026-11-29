import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { countByState } from '@/core/stats';
import { loadTaughtWords } from '@/data/session-candidates';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/**
 * Home's way into a Repaso of every taught word (design/DESIGN.md §14, Home), a quiet row under the Aprender card. It
 * counts the weak words, those Aprendiendo. Left out until a word is taught.
 */
export function RepasoRow() {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  const { db } = useDatabase();
  const load = useCallback(async () => {
    const taught = await loadTaughtWords(db, new Date(), null);
    // Counted as Estadísticas counts its states, so the two never disagree.
    const states = countByState(
      taught.map(({ wordId }) => wordId),
      new Map(taught.map(({ wordId, card }) => [wordId, card])),
    );
    return { taught: taught.length, weak: states.learning };
  }, [db]);
  const loaded = useFocusLoad(load, 'The Repaso row');
  if (loaded.status !== 'ready' || loaded.data.taught === 0) return null;
  const { weak } = loaded.data;

  return (
    <PressDown
      onPress={() => router.push('/repaso')}
      accessibilityRole="button"
      surfaceStyle={() => [
        styles.row,
        { minHeight: size.listRowMin, borderRadius: radius.lg, backgroundColor: colors.surface },
      ]}
    >
      <View style={styles.text}>
        <ThemedText variant="bodyStrong">{t('repaso.row')}</ThemedText>
        <ThemedText variant="body" color="textMuted">
          {weak > 0 ? t('repaso.weak', { count: weak }) : t('repaso.anytime')}
        </ThemedText>
      </View>
      <Icon name="chevronRight" color={colors.textMuted} size={size.iconMd} />
    </PressDown>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s6, paddingVertical: space.s4 },
  text: { flex: 1 },
});
