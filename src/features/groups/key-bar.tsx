import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { PartProgress } from '@/core/keys';
import { useTheme } from '@/ui/theme';

/**
 * A part's way to its key in three stretches (design/DESIGN.md §9, "The keys screen"): the words that already count, the
 * ones answered right today that count from another day (the same fill, fainter), and what is left. Lengths are in the
 * words the part needs, so a full bar is a key.
 */
export function KeyBar({ progress: { done, needed, waiting } }: { progress: PartProgress }) {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  const counted = Math.min(done, needed);
  const tomorrow = Math.min(waiting, needed - counted);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('group.keyProgress', { done, total: needed })}
      accessibilityValue={{ min: 0, max: 100, now: Math.round((counted / needed) * 100) }}
      style={[styles.track, { height: size.progressBarHeight, borderRadius: radius.pill, backgroundColor: colors.surfaceSunken }]}
    >
      <View style={{ flex: counted, backgroundColor: colors.primary }} />
      <View style={{ flex: tomorrow, backgroundColor: colors.primary, opacity: 0.4 }} />
      <View style={{ flex: needed - counted - tomorrow }} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', overflow: 'hidden' },
});
