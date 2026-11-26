import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon } from './icon';
import { PressDown } from './press-down';
import { duration, space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface ChoiceListProps<Value extends string> {
  options: readonly { value: Value; label: string; description?: string }[];
  /** Null while nothing is chosen. */
  value: Value | null;
  onChange: (value: Value) => void;
  /** What a screen reader says for the group. */
  accessibilityLabel: string;
}

/**
 * A few large choices, one per card, each with an optional line explaining it (design/DESIGN.md §11). The chosen one
 * shows a check, so it is never told apart by color alone.
 */
export function ChoiceList<Value extends string>({ options, value, onChange, accessibilityLabel }: ChoiceListProps<Value>) {
  const { colors, radius, size } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={styles.list}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PressDown
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={
              option.description === undefined ? option.label : `${option.label}. ${option.description}`
            }
            accessibilityState={{ checked: selected }}
            surfaceStyle={() => [
              styles.card,
              {
                minHeight: size.answerTileMinHeight,
                borderRadius: radius.lg,
                backgroundColor: selected ? colors.primarySoft : colors.surface,
                borderColor: selected ? colors.primary : colors.border,
              },
            ]}
          >
            <View style={styles.text}>
              <ThemedText variant="bodyStrong">{option.label}</ThemedText>
              {option.description !== undefined && (
                <ThemedText variant="caption" color="textMuted">
                  {option.description}
                </ThemedText>
              )}
            </View>
            {/* The check's room is always there, so choosing never re-wraps the text; it fades in and out. */}
            <Animated.View
              style={{
                opacity: selected ? 1 : 0,
                transitionProperty: 'opacity',
                transitionDuration: duration.instant,
              }}
            >
              <Icon name="check" color={colors.primaryText} size={size.iconMd} />
            </Animated.View>
          </PressDown>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.s3 },
  card: { flexDirection: 'row', alignItems: 'center', gap: space.s3, padding: space.s4, borderWidth: 2 },
  text: { flex: 1, gap: space.s1 },
});
