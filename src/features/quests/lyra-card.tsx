import { Canvas, Circle, RadialGradient } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import type { Quest } from '@/core/quests';
import { MascotSlot } from '@/ui/mascot-slot';
import { StarField } from '@/ui/star-field';
import { duration, invisible, space, stackedFontScale, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { usePop } from '@/ui/use-pop';

import { completedCount, lyraMood, lyraVariant } from './lyra-line';

/** A still gold light behind her once the day's quests are done. */
function Glow() {
  const { colors, size } = useTheme();
  const middle = { x: size.mascotMd / 2, y: size.mascotMd / 2 };
  return (
    <Canvas style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle c={middle} r={middle.x} opacity={0.5}>
        <RadialGradient c={middle} r={middle.x} colors={[colors.star, invisible(colors.star)]} />
      </Circle>
    </Canvas>
  );
}

/**
 * Lyra at the top of Misiones (design/DESIGN.md §14): a card of night sky with the mascot, a line about how today
 * stands and one pill per quest of the day. Read by a screen reader as one sentence. The first visit that finds the day
 * done (not `celebrated` yet) makes her pop.
 */
export function LyraCard({ daily, date, celebrated }: { daily: readonly Quest[]; date: string; celebrated: boolean }) {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  const mood = lyraMood(daily);
  const done = completedCount(daily);
  const line = t(`quests.lyra.${mood}.${lyraVariant(date)}`);
  const count = t('quests.lyra.count', { done, total: daily.length });
  const { style: popStyle, pop } = usePop();
  const allDone = mood === 'allDone';
  useEffect(() => {
    if (allDone && !celebrated) pop();
  }, [allDone, celebrated, pop]);
  return (
    <View
      accessible
      accessibilityLabel={t('quests.lyra.read', { line, count })}
      style={[styles.card, stacked && styles.stacked, { backgroundColor: colors.sky, borderRadius: radius.xl }]}
    >
      <StarField seed="quests-lyra" count={24} />
      <Animated.View style={popStyle}>
        {allDone && (
          <Animated.View
            entering={FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never)}
            style={StyleSheet.absoluteFill}
          >
            <Glow />
          </Animated.View>
        )}
        <MascotSlot size="md" avatar pose={allDone ? 'celebrating' : mood === 'notStarted' ? 'curious' : 'happy'} />
      </Animated.View>
      <View style={[styles.words, !stacked && styles.fill]}>
        <ThemedText variant="bodyStrong" color="starlight">
          {line}
        </ThemedText>
        <View style={styles.progress}>
          {daily.map((quest, index) => (
            <View
              key={quest.id}
              style={{
                width: size.lyraPillWidth,
                height: size.lyraPillHeight,
                borderRadius: radius.pill,
                backgroundColor: index < done ? colors.star : colors.starNew,
              }}
            />
          ))}
          <ThemedText variant="caption" color="starlight">
            {count}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.s3, padding: space.s4, overflow: 'hidden' },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
  fill: { flex: 1 },
  words: { gap: space.s2 },
  progress: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s2 },
});
