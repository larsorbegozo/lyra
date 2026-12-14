import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { WordState } from '@/core/learning';
import { Card } from '@/ui/card';
import { statsArt } from '@/ui/profile-art';
import { profileStats, size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** The states the learner has started on, most known first: the order the bar fills and the rows read in. */
const SHOWN = ['mastered', 'familiar', 'learning'] as const;

/**
 * The words the learner knows (Familiar and Dominada, as in Perfil), over a bar of the words started and a row per
 * state. The bar is decoration: the rows say the same in numbers.
 */
export function WordsCard({ words }: { words: Record<WordState, number> }) {
  const { t, i18n } = useTranslation();
  const { colors, radius } = useTheme();
  const number = new Intl.NumberFormat(i18n.language);
  const known = words.familiar + words.mastered;

  return (
    <Card>
      <View style={styles.header}>
        <Image source={statsArt.books.source} style={statsArt.books} />
        <View accessible style={styles.title}>
          <ThemedText variant="heading" accessibilityRole="header">
            {t('stats.words')}
          </ThemedText>
          <ThemedText variant="bodyStrong" color="textMuted">
            {t('stats.knownWords', { count: known, number: number.format(known) })}
          </ThemedText>
        </View>
      </View>
      <View
        style={[styles.bar, { borderRadius: radius.pill, backgroundColor: colors.surfaceSunken }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {SHOWN.map((state) => (
          <View key={state} style={{ flex: words[state], backgroundColor: profileStats[state] }} />
        ))}
      </View>
      <View>
        {SHOWN.map((state) => (
          <View key={state} accessible style={styles.row}>
            <View style={[styles.swatch, { backgroundColor: profileStats[state] }]} />
            <ThemedText variant="bodyStrong" color="textMuted" style={styles.label}>
              {t(`stats.${state}`)}
            </ThemedText>
            <ThemedText variant="bodyStrong">{number.format(words[state])}</ThemedText>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.s4 },
  title: { flex: 1 },
  bar: { flexDirection: 'row', height: size.progressBarHeight, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3, minHeight: space.s8 },
  swatch: { width: space.s3, height: space.s3, borderRadius: space.s1 },
  label: { flex: 1 },
});
