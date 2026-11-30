import { Canvas, Path } from '@shopify/react-native-skia';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon } from './icon';
import { PressDown } from './press-down';
import { invisible, size as sizes, space, tabularNumbers, useTheme } from './theme';
import { ThemedText } from './themed-text';
import { usePop } from './use-pop';

interface KeyChipProps {
  /** The count, already formatted for the interface language. */
  count: string;
  /** The whole chip in words, for example "2 llaves. Elegir qué abrir". */
  accessibilityLabel: string;
  /** No pill behind it, so it does not compete with a lit card (Home). */
  quiet?: boolean;
  /** Share of the way to the next key, 0 to 1, drawn as a ring around the key; null draws none. */
  progress?: number | null;
  /** A key not looked at yet: the chip is gold (design/DESIGN.md §9, Making keys visible). */
  fresh?: boolean;
  /** Opens the spend-a-key list. Without it the chip only shows the count. */
  onPress?: () => void;
}

const RING = sizes.iconMd + space.s2;
const STROKE = 2;
const R = RING / 2 - STROKE;
const C = RING / 2;
// A circle starting at the top, drawn clockwise, so trimming it at `progress` fills from twelve o'clock.
const CIRCLE = `M ${C} ${C - R} A ${R} ${R} 0 1 1 ${C - 0.01} ${C - R}`;

/** The key, with a ring that fills toward the next one. */
function KeyMark({ progress, color, track }: { progress: number | null; color: string; track: string }) {
  if (progress === null) return <Icon name="key" color={color} />;
  return (
    <View style={styles.ring}>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden>
        <Path path={CIRCLE} color={track} style="stroke" strokeWidth={STROKE} />
        <Path
          path={CIRCLE}
          color={color}
          style="stroke"
          strokeWidth={STROKE}
          strokeCap="round"
          start={0}
          end={Math.min(1, Math.max(0, progress))}
        />
      </Canvas>
      <Icon name="key" color={color} size={sizes.iconSm} />
    </View>
  );
}

/** The keys the learner holds (design/DESIGN.md §9): a key and a count, which opens the spend-a-key list. */
export function KeyChip({ count, accessibilityLabel, quiet = false, progress = null, fresh = false, onPress }: KeyChipProps) {
  const { colors, radius, size } = useTheme();
  const { style, pop } = usePop();
  const wasFresh = useRef(fresh);

  // Pops when a key arrives while the chip is on screen, never on first appearance.
  useEffect(() => {
    if (fresh && !wasFresh.current) pop();
    wasFresh.current = fresh;
  }, [fresh, pop]);

  const surface = [
    styles.chip,
    {
      minHeight: size.touchMin,
      minWidth: size.touchMin,
      borderRadius: radius.pill,
      backgroundColor: fresh ? colors.star : quiet ? invisible(colors.surface) : colors.surface,
      borderColor: fresh ? colors.star : quiet ? invisible(colors.border) : colors.border,
    },
  ];
  const content = (
    <>
      <KeyMark progress={progress} color={fresh ? colors.sky : colors.star} track={fresh ? colors.star : colors.border} />
      {/* Capped, so at the largest system text the count does not take the title's room. */}
      <ThemedText variant="label" color={fresh ? 'sky' : quiet ? 'textMuted' : 'starText'} maxFontSizeMultiplier={1.3} style={tabularNumbers}>
        {count}
      </ThemedText>
    </>
  );
  if (onPress === undefined) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel} style={surface}>
        {content}
      </View>
    );
  }
  return (
    <Animated.View style={style}>
      <PressDown
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        surfaceStyle={() => surface}
      >
        {content}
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
  ring: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
});
