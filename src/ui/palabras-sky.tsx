import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import cloudHigh from '../../assets/words/sky/cloud-high.png';
import cloudLow from '../../assets/words/sky/cloud-low.png';
import star from '../../assets/words/sky/star.png';
import valley from '../../assets/words/sky/valley.png';
import { palabrasSky } from './theme';
import { useLoop } from './use-loop';

/** Everything below is placed on Lars's 400dp-wide drawing and scaled to the screen's width. */
const REFERENCE_WIDTH = 400;
/** One lap of the stars. */
const PERIOD_MS = 12000;

/** Each star: where it is, its diameter, and when in the lap it shines brightest (ms). */
const STARS = [
  [216, 18, 17, 1200],
  [296, 53, 11, 6200],
  [153, 23, 2, 4100],
  [183, 38, 2, 9100],
  [203, 26, 1.8, 7300],
  [224, 33, 1.6, 10300],
  [250, 23, 2, 2700],
  [268, 39, 1.7, 5100],
  [143, 38, 1.7, 8200],
  [157, 43, 1.6, 11300],
  [318, 86, 2, 3400],
] as const;
/** Each cloud bank: its left edge, top, width and lap (ms). The far one is slower. */
const BANKS = [
  { source: cloudHigh, left: 309, top: -11, width: 114, ms: 24000 },
  { source: cloudLow, left: 351, top: 43, width: 81, ms: 12000 },
] as const;

/** The art's own proportions. */
const CLOUD_RATIO = 34 / 96;
const VALLEY_RATIO = 86 / 320;
/** Big stars rest at 65% and dots at 48%; a big one swells over 1.05 s each side of its peak, a dot over 0.58 s. */
const BIG = { rest: 0.65, span: 1050 };
const DOT = { rest: 0.48, span: 580 };

/**
 * The night behind a group's word list (design/DESIGN.md §14, Learn): plum sky, stars that swell in turn, two cloud banks
 * crossing and the valley at the foot. Fills its parent, takes no touches and is hidden from screen readers. Still
 * (stars at rest, clouds where they are) with reduce motion, off screen and when frames are slow, as every ambient loop.
 */
export function PalabrasSky() {
  const { width } = useWindowDimensions();
  const unit = width / REFERENCE_WIDTH;
  const lap = useLoop(PERIOD_MS);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.sky]}
    >
      <Image source={valley} style={{ position: 'absolute', bottom: 0, width, height: width * VALLEY_RATIO }} />
      {BANKS.map((bank) => (
        <Bank key={bank.ms} {...bank} unit={unit} />
      ))}
      {STARS.map(([x, y, size, peak]) => (
        <Star key={`${x}-${y}`} x={x * unit} y={y * unit} size={size * unit} peak={peak / PERIOD_MS} big={size > 4} lap={lap} />
      ))}
    </View>
  );
}

interface BankProps {
  source: (typeof BANKS)[number]['source'];
  left: number;
  top: number;
  width: number;
  ms: number;
  unit: number;
}

/** Two copies of a cloud bank side by side slide right by one copy per lap, so the end of one meets the start of the next. */
function Bank({ source, left, top, width, ms, unit }: BankProps) {
  const copy = width * unit;
  const time = useLoop(ms);
  const slid = useAnimatedStyle(() => ({ transform: [{ translateX: copy * (time.value - 1) }] }));
  return (
    <View style={[styles.bank, { left: left * unit, top: top * unit, height: copy * CLOUD_RATIO }]}>
      <Animated.View style={[{ width: 2 * copy, height: '100%' }, slid]}>
        {[0, 1].map((place) => (
          // A hair wider than its slot, so no seam shows between the two.
          <Image key={place} source={source} resizeMode="stretch" style={{ position: 'absolute', left: copy * place, width: copy + 0.4, height: '100%' }} />
        ))}
      </Animated.View>
      <View style={styles.fade} />
    </View>
  );
}

interface StarProps {
  x: number;
  y: number;
  size: number;
  /** When it shines brightest, as a share of the lap. */
  peak: number;
  big: boolean;
  lap: SharedValue<number>;
}

function Star({ x, y, size, peak, big, lap }: StarProps) {
  const { rest, span } = big ? BIG : DOT;
  const reach = span / PERIOD_MS;
  const shine = useAnimatedStyle(() => {
    const from = Math.abs(lap.value - peak);
    // A half cosine around the peak: it swells smoothly and is back at rest by `reach`.
    const swell = from < reach ? 0.5 + 0.5 * Math.cos((Math.PI * from) / reach) : 0;
    return { opacity: rest + (1 - rest) * swell };
  });
  const place = { position: 'absolute' as const, left: x - size / 2, top: y - size / 2, width: size, height: size };
  return big ? (
    <Animated.Image source={star} style={[place, shine]} />
  ) : (
    <Animated.View style={[place, { backgroundColor: palabrasSky.star }, shine]} />
  );
}

const styles = StyleSheet.create({
  sky: { backgroundColor: palabrasSky.sky, overflow: 'hidden' },
  bank: { position: 'absolute', right: 0, overflow: 'hidden' },
  fade: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '32%', experimental_backgroundImage: palabrasSky.cloudFade },
});
