import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, I18nManager, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { space, tabularNumbers, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { usePop } from '@/ui/use-pop';

import { clock } from '../games/clock';

/** The seconds the clock stands out for, and those a screen reader hears one by one. */
const LAST_SECONDS = 10;
const COUNTED_ALOUD = 5;
/** How often the seconds are read; the number on screen changes once a second. */
const TICK_MS = 200;

const secondsUntil = (endsAtMs: number): number => Math.max(0, Math.ceil((endsAtMs - clock()) / 1000));

/** The clock of a run: a bar that drains on the UI thread, with the seconds left beside it. */
export function RunClock({ endsAtMs, totalMs }: { endsAtMs: number; totalMs: number }) {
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
          { height: size.progressBarHeight, borderRadius: radius.pill, backgroundColor: colors.surfaceSunken },
        ]}
      >
        <Animated.View
          style={[
            styles.fill,
            { backgroundColor: colors.primary, transformOrigin: I18nManager.isRTL ? 'right' : 'left' },
            fill,
          ]}
        />
      </View>
      <Animated.View style={popStyle}>
        <ThemedText variant={seconds <= LAST_SECONDS ? 'title' : 'bodyStrong'} color="primaryText" style={tabularNumbers}>
          {seconds}
        </ThemedText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  track: { flex: 1, overflow: 'hidden' },
  fill: { height: '100%', width: '100%' },
});
