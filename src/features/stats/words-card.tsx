import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { WORD_STATES } from '@/core/learning';
import type { WordState } from '@/core/learning';
import { Card } from '@/ui/card';
import { StateBadge } from '@/ui/state-badge';
import { size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** Most known first: the order the bar fills and the rows read in. */
const MOST_KNOWN_FIRST = [...WORD_STATES].reverse();

/**
 * The words the learner knows (Familiar and Dominada, as in Perfil), over a bar of the whole pack and a row per state.
 * The bar is decoration: the rows say the same in numbers.
 */
export function WordsCard({ words }: { words: Record<WordState, number> }) {
  const { t, i18n } = useTranslation();
  const { colors, radius } = useTheme();
  const number = new Intl.NumberFormat(i18n.language);
  const known = words.familiar + words.mastered;
  const fills: Record<WordState, string> = {
    mastered: colors.star,
    familiar: colors.familiarText,
    learning: colors.primary,
    new: colors.surfaceSunken,
  };

  return (
    <Card title={t('stats.words')}>
      <View accessible style={styles.known}>
        <ThemedText variant="display">{number.format(known)}</ThemedText>
        <ThemedText variant="bodyStrong">{t('stats.knownWords', { count: known })}</ThemedText>
      </View>
      <View
        style={[styles.bar, { borderRadius: radius.pill }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {MOST_KNOWN_FIRST.map((state) => (
          <View key={state} style={{ flex: words[state], backgroundColor: fills[state] }} />
        ))}
      </View>
      <View>
        {MOST_KNOWN_FIRST.map((state) => (
          <View key={state} accessible style={styles.row}>
            <StateBadge state={state} />
            <ThemedText variant="bodyStrong">{number.format(words[state])}</ThemedText>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  known: { gap: space.s1 },
  bar: { flexDirection: 'row', height: size.progressBarHeight, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: space.s8 },
});
