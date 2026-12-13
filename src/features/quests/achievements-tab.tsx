import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Achievement } from '@/core/quests';
import { ProgressBar } from '@/ui/progress-bar';
import { StarField } from '@/ui/star-field';
import { space, stackedFontScale, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { earnedAchievements, pendingAchievements } from './achievement-order';
import { Arrive } from '@/ui/arrive';
import { MedalDisc } from './medal';
import { MedalGrid } from './medal-grid';

/** How many are earned, on a card of night sky under a gold trophy. */
function Summary({ earned, total }: { earned: number; total: number }) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  // At a large font the trophy goes above the count, so no word of it is split.
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  const line = t('quests.earnedOf', { count: earned, total });
  return (
    <View
      accessible
      accessibilityLabel={line}
      style={[styles.summary, stacked && styles.stacked, { backgroundColor: colors.sky, borderRadius: radius.xl }]}
    >
      <StarField seed="achievements" count={24} />
      <MedalDisc metric="wholeParts" progress={1} earned />
      <View style={[styles.words, stacked ? styles.across : styles.fill]}>
        <ThemedText variant="heading" color="starlight">
          {line}
        </ThemedText>
        <View style={styles.bar}>
          <ProgressBar progress={earned / total} from={0} tone="star" onSky accessibilityLabel={line} />
        </View>
      </View>
    </View>
  );
}

interface ShelfProps {
  title: string;
  note?: string;
  achievements: Achievement[];
  arriveFrom: number;
}

function Shelf({ title, note, achievements, arriveFrom }: ShelfProps) {
  if (achievements.length === 0) return null;
  return (
    <View style={styles.shelf}>
      <ThemedText variant="heading" accessibilityRole="header">
        {title}
      </ThemedText>
      {note !== undefined && (
        <ThemedText variant="caption" color="textMuted">
          {note}
        </ThemedText>
      )}
      <MedalGrid achievements={achievements} large arriveFrom={arriveFrom} />
    </View>
  );
}

/** Logros, Misiones' third tab (design/DESIGN.md §14): how many are earned, then those, then the ones still to get. */
export function AchievementsTab({ achievements }: { achievements: readonly Achievement[] }) {
  const { t } = useTranslation();
  const earned = earnedAchievements(achievements);
  return (
    <View style={styles.tab}>
      <Arrive index={0}>
        <Summary earned={earned.length} total={achievements.length} />
      </Arrive>
      <Shelf title={t('quests.got')} achievements={earned} arriveFrom={1} />
      <Shelf
        title={t('quests.toGet')}
        note={t('quests.closestFirst')}
        achievements={pendingAchievements(achievements)}
        arriveFrom={1 + earned.length}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { gap: space.s6 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.s4, padding: space.s5, overflow: 'hidden' },
  stacked: { flexDirection: 'column' },
  words: { gap: space.s2 },
  fill: { flex: 1 },
  across: { alignSelf: 'stretch' },
  bar: { flexDirection: 'row' },
  shelf: { gap: space.s3 },
});
