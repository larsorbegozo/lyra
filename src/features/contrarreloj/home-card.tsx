import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { loadTaughtWords } from '@/data/session-candidates';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { MIN_RUN_WORDS } from './formats';

/** A few still stars on the card, as shares of its width and height, kept to its edges so none lands on the text. */
const STARS = [
  { left: '58%', top: '7%' },
  { left: '92%', top: '14%' },
  { left: '95%', top: '74%' },
  { left: '72%', top: '90%' },
] as const;

/**
 * Home's way into Contrarreloj (design/DESIGN.md §14): a card that stands apart from Aprender and Repaso without being a
 * second primary button. Left out until a word is taught, and muted until enough are.
 */
export function ContrarrelojCard() {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  const { db } = useDatabase();
  const load = useCallback(async () => (await loadTaughtWords(db, new Date(), null)).length, [db]);
  const taught = useFocusLoad(load, 'The Contrarreloj card');
  if (taught.status !== 'ready' || taught.data === 0) return null;
  const locked = taught.data < MIN_RUN_WORDS;
  const line = locked ? t('contrarreloj.locked', { total: MIN_RUN_WORDS }) : t('contrarreloj.pitch');

  return (
    <PressDown
      onPress={() => router.push('/contrarreloj')}
      disabled={locked}
      accessibilityRole="button"
      accessibilityState={{ disabled: locked }}
      surfaceStyle={() => [
        styles.card,
        {
          borderRadius: radius.xl,
          backgroundColor: colors.primarySoft,
          borderColor: locked ? colors.border : colors.primary,
          boxShadow: locked ? undefined : [{ offsetX: 0, offsetY: 0, blurRadius: space.s4, color: colors.primary }],
        },
      ]}
    >
      {!locked &&
        STARS.map((star) => <View key={star.left} style={[styles.star, star, { backgroundColor: colors.starlight }]} />)}
      <View
        style={[
          styles.badge,
          {
            width: size.touchMin,
            height: size.touchMin,
            borderRadius: radius.pill,
            backgroundColor: locked ? colors.surfaceSunken : colors.primary,
          },
        ]}
      >
        <Icon name="stopwatch" color={locked ? colors.textMuted : colors.onPrimary} size={size.iconMd} />
      </View>
      <View style={styles.text}>
        <ThemedText variant="title">{t('contrarreloj.title')}</ThemedText>
        <ThemedText variant="body" color="textMuted">
          {line}
        </ThemedText>
      </View>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.s4, padding: space.s4, borderWidth: 1 },
  badge: { alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  star: { position: 'absolute', width: space.s1 / 2, height: space.s1 / 2, borderRadius: space.s1 / 4 },
});
