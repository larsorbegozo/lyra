import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { useAmbientScope } from '@/ui/ambient-scope';
import { ease } from '@/ui/theme';
import { useFrameWatchdog } from '@/ui/use-frame-watchdog';

/** The pulse (design/DESIGN.md §14 Home). */
const PERIOD_MS = 2400;
const RING_WIDTH = 2;
const REACH = 9;
const START_OPACITY = 0.85;
const STILL_OPACITY = 0.5;
/** The card's own border, which the rings start on top of. */
const CARD_BORDER = 1;

const enter = Easing.bezierFn(...ease.enter);

interface PulseRingsProps {
  /** The card's corner radius. */
  radius: number;
  color: string;
}

/**
 * Two rings that leave the lit Aprender card's border and fade out, half a period apart. They are decoration, drawn over
 * the card's border from inside it. With reduce motion, or once the phone cannot keep up, one still ring stays.
 */
export function PulseRings({ radius, color }: PulseRingsProps) {
  const reduceMotion = useReducedMotion();
  const inView = useAmbientScope()?.inView ?? true;
  const stopped = useFrameWatchdog(!reduceMotion);
  const clock = useSharedValue(0);
  const size = useSharedValue({ width: 0, height: 0 });

  useEffect(() => {
    if (reduceMotion || !inView) return;
    clock.set(0);
    clock.set(withRepeat(withTiming(1, { duration: PERIOD_MS, easing: Easing.linear }), -1));
    return () => cancelAnimation(clock);
  }, [reduceMotion, inView, clock]);

  const ring = { still: reduceMotion, stopped, clock, size, radius, color };

  return (
    <View
      style={styles.rings}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        size.set({ width, height });
      }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Ring {...ring} offset={0} />
      <Ring {...ring} offset={0.5} />
    </View>
  );
}

interface RingProps extends PulseRingsProps {
  still: boolean;
  stopped: SharedValue<boolean>;
  /** 0 to 1 over one period. */
  clock: SharedValue<number>;
  size: SharedValue<{ width: number; height: number }>;
  /** How far ahead of the clock this ring is, in periods. */
  offset: number;
}

/** One ring. It grows by scale, so nothing is laid out or redrawn per frame. */
function Ring({ still, stopped, clock, size, offset, radius, color }: RingProps) {
  const animated = useAnimatedStyle(() => {
    const { width, height } = size.value;
    if (still || stopped.value || width === 0 || height === 0) {
      // Only the first ring stays when the pulse holds still.
      return { opacity: offset === 0 ? STILL_OPACITY : 0, transform: [{ scaleX: 1 }, { scaleY: 1 }] };
    }
    const progress = enter((clock.value + offset) % 1);
    const grow = 2 * REACH * progress;
    return {
      opacity: START_OPACITY * (1 - progress),
      transform: [{ scaleX: 1 + grow / width }, { scaleY: 1 + grow / height }],
    };
  });

  return <Animated.View testID="pulse-ring" style={[styles.ring, { borderRadius: radius, borderColor: color }, animated]} />;
}

const styles = StyleSheet.create({
  rings: { position: 'absolute', top: -CARD_BORDER, right: -CARD_BORDER, bottom: -CARD_BORDER, left: -CARD_BORDER },
  ring: { ...StyleSheet.absoluteFill, borderWidth: RING_WIDTH },
});
