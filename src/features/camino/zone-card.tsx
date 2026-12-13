import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Today } from '@/features/home/use-today';
import { ProgressBar } from '@/ui/progress-bar';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

interface ZoneCardProps {
  /** The zone in view, from 0. */
  zone: number;
  steps: { done: number; total: number };
  /** Null until it is read. */
  today: Today | null;
  /** Distance from the top of the screen. */
  top: number;
}

/** The card floating over the top of the path: the zone in view, its steps done and today's goal. */
export function ZoneCard({ zone, steps, today, top }: ZoneCardProps) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const name = t('camino.zone', { number: zone + 1 });
  const stepsLine = t('camino.zoneSteps', { done: steps.done, count: steps.total });
  const goalLine =
    today === null ? null : t(today.answered < today.goal ? 'home.goalShort' : 'home.goalReached', { done: today.answered, goal: today.goal });
  return (
    <View
      accessible
      accessibilityLabel={[name, stepsLine, goalLine].filter(Boolean).join(', ')}
      style={[styles.card, { top, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.xl }]}
    >
      <View style={styles.row}>
        <ThemedText variant="label">{name}</ThemedText>
        <ThemedText variant="caption" color="textMuted">
          {stepsLine}
        </ThemedText>
      </View>
      <ProgressBar progress={steps.total === 0 ? 0 : steps.done / steps.total} tone="primary" accessibilityLabel={name} />
      {goalLine === null ? null : (
        <ThemedText variant="caption" color="textMuted">
          {goalLine}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', left: screenGutter, right: screenGutter, borderWidth: 1, paddingHorizontal: space.s4, paddingVertical: space.s2, gap: space.s2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
