import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { Flame } from './icon';
import { PressDown } from './press-down';
import { space, spring, tabularNumbers, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface StreakChipProps {
  /** The count, already formatted for the interface language. */
  count: string;
  /** Today already counts. */
  lit: boolean;
  /** The whole chip in words, for example "Racha de 4 días, hoy cuenta". */
  accessibilityLabel: string;
  onPress: () => void;
}

/** Size the chip springs back from when its count changes. */
const POP_FROM = 0.92;

/** The streak: a flame and the days in a row (design/DESIGN.md §11, StreakChip). */
export function StreakChip({ count, lit, accessibilityLabel, onPress }: StreakChipProps) {
  const { colors, radius, size } = useTheme();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const shownCount = useRef(count);

  // Pops when the count changes while on screen (coming back from a session), never on first appearance.
  useEffect(() => {
    if (shownCount.current !== count && !reduceMotion) {
      scale.value = POP_FROM;
      scale.value = withSpring(1, spring.pop);
    }
    shownCount.current = count;
  }, [count, reduceMotion, scale]);

  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={motion}>
      <PressDown
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        surfaceStyle={() => [
          styles.chip,
          {
            minHeight: size.touchMin,
            minWidth: size.touchMin,
            borderRadius: radius.pill,
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Flame lit={lit} />
        <ThemedText variant="label" color={lit ? 'starText' : 'textMuted'} style={tabularNumbers}>
          {count}
        </ThemedText>
      </PressDown>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s1,
    borderWidth: 1,
    paddingHorizontal: space.s3,
  },
});
