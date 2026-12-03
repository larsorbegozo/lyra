import { Canvas, Circle, Path } from '@shopify/react-native-skia';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Achievement, AchievementMetric } from '@/core/quests';
import { formatDay, parseLocalDate } from '@/features/vocabulary/format-date';
import { Icon } from '@/ui/icon';
import { space, stackedFontScale, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { METRIC_ICONS } from './metric-icons';
import { achievementTitle } from './titles';

/** A circle as two half turns from the top, clockwise, so a share of it can be drawn. */
const ringPath = (middle: number, radius: number) =>
  `M ${middle} ${middle - radius} a ${radius} ${radius} 0 1 1 0 ${radius * 2} a ${radius} ${radius} 0 1 1 0 ${-radius * 2}`;

interface DiscProps {
  metric: AchievementMetric;
  /** Share done, from 0 to 1. */
  progress: number;
  earned: boolean;
  large?: boolean;
}

/** A medal's face: gold once earned, and until then a ring as far as the progress has come. */
export function MedalDisc({ metric, progress, earned, large = false }: DiscProps) {
  const { colors, radius, size } = useTheme();
  const side = large ? size.medalDiscLarge : size.medalDisc;
  const middle = side / 2;
  const ring = ringPath(middle, middle - size.medalRing / 2);
  return (
    <View
      style={[
        styles.centered,
        { width: side, height: side, borderRadius: radius.pill },
        earned && { backgroundColor: colors.star },
      ]}
    >
      {!earned && (
        <Canvas style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Circle cx={middle} cy={middle} r={middle - size.medalRing} color={colors.surfaceSunken} />
          <Path path={ring} color={colors.border} style="stroke" strokeWidth={size.medalRing} />
          <Path path={ring} color={colors.primary} style="stroke" strokeWidth={size.medalRing} end={progress} />
        </Canvas>
      )}
      <Icon name={METRIC_ICONS[metric]} color={earned ? colors.onTile : colors.textDisabled} size={size.iconLg} filled={earned} />
    </View>
  );
}

/**
 * One achievement as a medal (design/DESIGN.md §14, Misiones): its disc, its title, and the day it was earned or how far
 * it is. At a large font the disc goes beside the words. Read by a screen reader as one sentence; not tappable.
 */
export function Medal({ achievement, large }: { achievement: Achievement; large?: boolean }) {
  const { t, i18n } = useTranslation();
  const { colors, elevation, radius } = useTheme();
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  const { metric, progress, target, completedOn } = achievement;
  const title = achievementTitle(t, achievement);
  const date = completedOn === null ? null : formatDay(i18n.language, parseLocalDate(completedOn));
  return (
    <View
      accessible
      accessibilityLabel={
        date === null ? t('quests.readProgress', { title, progress, target }) : t('quests.readEarned', { title, date })
      }
      style={[
        styles.card,
        stacked ? styles.beside : styles.upright,
        elevation[1],
        { backgroundColor: colors.surface, borderRadius: radius.tile },
      ]}
    >
      <MedalDisc metric={metric} progress={progress / target} earned={date !== null} large={large} />
      <View style={[styles.words, stacked ? styles.fill : styles.upright]}>
        <ThemedText variant="label" style={!stacked && styles.middle}>
          {title}
        </ThemedText>
        <ThemedText variant="caption" color={date === null ? 'textMuted' : 'starText'} style={styles.count}>
          {date ?? t('quests.count', { progress, target })}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexGrow: 1, gap: space.s2, paddingVertical: space.s3, paddingHorizontal: space.s2 },
  centered: { alignItems: 'center', justifyContent: 'center' },
  upright: { alignItems: 'center' },
  beside: { flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s4 },
  words: { gap: space.s1 },
  fill: { flex: 1 },
  middle: { textAlign: 'center' },
  count: { fontVariant: ['tabular-nums'] },
});
