import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { skyLabel } from '@/features/constellation/sky-label';
import { Constellation } from '@/ui/constellation';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { useReveal } from '@/ui/use-reveal';

import type { SessionSummary } from './session-summary';

interface SessionResultsProps {
  correct: number;
  total: number;
  /** Null when the sky could not be read: the results then show only the answers. */
  summary: SessionSummary | null;
}

/**
 * The end of a session (design/DESIGN.md §14, "Session results"): how many words were right first try, then the chapter's
 * constellation with the stars this session brightened lighting one by one (a tap skips it), and what the session gained.
 */
export function SessionResults({ correct, total, summary }: SessionResultsProps) {
  const { t } = useTranslation();
  const { reveal, skip } = useReveal(summary?.sky?.steps ?? []);
  const chapter = summary?.sky?.chapter;

  return (
    <View style={styles.stack}>
      <ThemedText variant="display" accessibilityRole="header">
        {t('study.complete')}
      </ThemedText>
      {chapter !== undefined && (
        // The tap only skips the animation, which a screen reader does not need: it reads the finished sky's label.
        <Pressable onPress={skip} accessible={false} style={styles.sky}>
          <Constellation
            stars={chapter.stars}
            lines={chapter.lines}
            reveal={reveal}
            accessibilityLabel={skyLabel(t, chapter)}
          />
          <ThemedText variant="caption" color="textMuted">
            {chapter.title}
          </ThemedText>
        </Pressable>
      )}
      <ThemedText variant="body">{t('study.firstTry', { correct, total })}</ThemedText>
      {summary !== null && summary.newWords > 0 && (
        <ThemedText variant="body">{t('study.newWords', { count: summary.newWords })}</ThemedText>
      )}
      {summary !== null && summary.movedUp > 0 && (
        <ThemedText variant="body">{t('study.movedUp', { count: summary.movedUp })}</ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.s4 },
  sky: { gap: space.s2 },
});
