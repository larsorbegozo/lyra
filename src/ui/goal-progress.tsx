import { StyleSheet, View } from 'react-native';

import { Icon } from './icon';
import { ProgressBar } from './progress-bar';
import { space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface GoalProgressProps {
  /** Share of the goal done; above 1 is drawn as full. */
  progress: number;
  /** The goal in words ("Meta de hoy: 14 de 20", or that it is met). */
  label: string;
}

/** Today's daily goal: a line and a bar (design/DESIGN.md §11, GoalProgress). A screen reader reads the line. */
export function GoalProgress({ progress, label }: GoalProgressProps) {
  const { colors, size } = useTheme();
  const reached = progress >= 1;
  return (
    <View accessible accessibilityLabel={label} style={styles.block}>
      <View style={styles.line}>
        {reached && <Icon name="check" color={colors.star} size={size.iconXs} />}
        <ThemedText variant="caption" color={reached ? 'starText' : 'textMuted'} style={styles.label}>
          {label}
        </ThemedText>
      </View>
      <View style={styles.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <ProgressBar progress={progress} tone="primary" accessibilityLabel={label} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.s1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
  label: { flexShrink: 1 },
  // The bar's track takes the room a row gives it.
  bar: { flexDirection: 'row' },
});
