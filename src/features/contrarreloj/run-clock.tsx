import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, I18nManager, Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { duration, space, tabularNumbers, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { usePop } from '@/ui/use-pop';

import timer from '../../../assets/games/timer.png';
import { clock } from '../games/clock';

/** The seconds the clock stands out for, and those a screen reader hears one by one. */
const LAST_SECONDS = 10;
const COUNTED_ALOUD = 5;
/** How often the seconds are read; the number on screen changes once a second. */
const TICK_MS = 200;

const secondsUntil = (endsAtMs: number): number => Math.max(0, Math.ceil((endsAtMs - clock()) / 1000));

/** Time won or lost, floating up from the seconds and fading (still, then fading, with reduce motion). */
function Change({ seconds }: { seconds: number }) {
  const { i18n } = useTranslation();
  const rise = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    // Reduce motion skips the rise by itself; the fade is kept, as it is what takes the number away.
    rise.set(withTiming(-space.s3, { duration: duration.slow }));
    const fade = withTiming(0, { duration: duration.fast, reduceMotion: ReduceMotion.Never });
    // The wait is kept too: without it reduce motion would take the number away as it appears.
    opacity.set(withDelay(duration.slow, fade, ReduceMotion.Never));
  }, [rise, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ translateY: rise.get() }] }));
  // The plus is written here: Hermes does not offer `signDisplay` everywhere.
  const number = new Intl.NumberFormat(i18n.language).format(seconds);
  const text = seconds > 0 ? `+${number}` : number;

  return (
    <Animated.View style={[styles.change, style]} pointerEvents="none">
      <ThemedText variant="label" color="starText" style={tabularNumbers}>
        {text}
      </ThemedText>
    </Animated.View>
  );
}

interface RunClockProps {
  endsAtMs: number;
  /** The most the clock holds: a full bar. */
  totalMs: number;
  /** What the last answer did to it, if anything. */
  change: { seconds: number; answer: number } | null;
}

/** The clock of a run: a bar that drains on the UI thread, with the seconds left beside it. */
export function RunClock({ endsAtMs, totalMs, change }: RunClockProps) {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  const [seconds, setSeconds] = useState(() => secondsUntil(endsAtMs));
  const share = useSharedValue(1);
  const { style: popStyle, pop } = usePop();
  const announced = useRef<number | null>(null);

  useEffect(() => {
    const left = Math.max(0, endsAtMs - clock());
    share.set(Math.min(1, left / totalMs));
    // The bar is information, not decoration, so reduce motion keeps it draining.
    share.set(withTiming(0, { duration: left, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
    const timer = setInterval(() => setSeconds(secondsUntil(endsAtMs)), TICK_MS);
    return () => clearInterval(timer);
  }, [endsAtMs, totalMs, share]);

  useEffect(() => {
    if (seconds <= LAST_SECONDS) pop();
    const speak = seconds > 0 && (seconds % LAST_SECONDS === 0 || seconds <= COUNTED_ALOUD);
    if (speak && announced.current !== seconds) {
      announced.current = seconds;
      AccessibilityInfo.announceForAccessibility(t('contrarreloj.secondsLeft', { count: seconds }));
    }
  }, [seconds, pop, t]);

  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: share.get() }] }));

  return (
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={t('contrarreloj.secondsLeft', { count: seconds })}
      style={styles.row}
    >
      <View
        style={[
          styles.track,
          { height: size.progressBarTall, borderRadius: radius.pill, backgroundColor: colors.surfaceSunken, borderColor: colors.border },
        ]}
      >
        <Animated.View
          style={[
            styles.fill,
            { borderRadius: radius.pill, backgroundColor: colors.starText, transformOrigin: I18nManager.isRTL ? 'right' : 'left' },
            fill,
          ]}
        />
      </View>
      <View>
        <Animated.View style={[styles.seconds, popStyle]}>
          <Image source={timer} />
          <ThemedText variant={seconds <= LAST_SECONDS ? 'title' : 'bodyStrong'} color="starText" style={tabularNumbers}>
            {t('contrarreloj.secondsShort', { count: seconds })}
          </ThemedText>
        </Animated.View>
        {change !== null && <Change key={change.answer} seconds={change.seconds} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  track: { flex: 1, overflow: 'hidden', borderWidth: 1, padding: space.s1 / 2 },
  seconds: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
  fill: { height: '100%', width: '100%' },
  // Under the seconds, so it takes no room and moves nothing.
  change: { position: 'absolute', top: '100%', end: 0 },
});
