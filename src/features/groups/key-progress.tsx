import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { PartProgress } from '@/core/keys';
import { ProgressBar } from '@/ui/progress-bar';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/**
 * How near a part is to its key (design/DESIGN.md §9, "Why a key has not come"): the words still missing, the bar, and
 * the rule that explains why: a word counts once it is right on two different days, so what was answered right today
 * is said to count from another day.
 */
export function KeyProgress({
  progress: { done, needed, waiting },
  heading = 'label',
  rule = true,
}: {
  progress: PartProgress;
  /** The text style of the first line: the part's header is quiet, the results are not. */
  heading?: 'label' | 'bodyStrong';
  /** Whether to say the rule when nothing is waiting: a list of parts says it once, above. */
  rule?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.key}>
      <ThemedText variant={heading}>{t('group.remaining', { count: needed - done })}</ThemedText>
      <View style={styles.bar}>
        <ProgressBar
          progress={done / needed}
          tone="primary"
          accessibilityLabel={t('group.keyProgress', { done, total: needed })}
        />
      </View>
      {(waiting > 0 || rule) && (
        <ThemedText variant="caption">
          {waiting > 0 ? t('group.waiting', { count: waiting }) : t('group.rule')}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  key: { gap: space.s1 },
  bar: { flexDirection: 'row' },
});
