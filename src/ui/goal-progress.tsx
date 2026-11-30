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
  /** Straight on the screen: label and bar side by side, the bar under the label when they do not fit. */
  inline?: boolean;
}

/** Today's daily goal: a line and a bar (design/DESIGN.md §11, GoalProgress). A screen reader reads the line. */
export function GoalProgress({ progress, label, inline = false }: GoalProgressProps) {
  const { colors, scheme, size } = useTheme();
  const reached = progress >= 1;
  return (
    <View accessible accessibilityLabel={label} style={inline ? styles.row : styles.block}>
      <View style={styles.line}>
        {reached && <Icon name="check" color={colors.star} size={size.iconXs} />}
        <ThemedText variant="caption" color={reached ? 'starText' : 'textMuted'} style={styles.label}>
          {label}
        </ThemedText>
      </View>
      <View style={[styles.bar, inline && styles.rest]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <ProgressBar progress={progress} tone="primary" accessibilityLabel={label} onSky={inline && scheme === 'dark'} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.s1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s3 },
  rest: { flexGrow: 1, flexBasis: space.s10 * 2 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
  label: { flexShrink: 1 },
  // The bar's track takes the room a row gives it.
  bar: { flexDirection: 'row' },
});
