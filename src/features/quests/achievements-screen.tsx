import { router } from 'expo-router';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Achievement } from '@/core/quests';
import { useDatabase } from '@/features/startup/database-provider';
import { ProgressBar } from '@/ui/progress-bar';
import { ScreenHeader } from '@/ui/screen-header';
import { StarField } from '@/ui/star-field';
import { screenGutter, space, stackedFontScale, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { earnedAchievements, pendingAchievements } from './achievement-order';
import { Arrive } from '@/ui/arrive';
import { MedalDisc } from './medal';
import { MedalGrid } from './medal-grid';
import { useAchievements } from './use-achievements';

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

/** All achievements (design/DESIGN.md §14, Misiones): how many are earned, then those, then the ones still to get. */
export function AchievementsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const loaded = useAchievements(db);
  const earned = loaded.status === 'ready' ? earnedAchievements(loaded.data) : [];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader title={t('quests.achievements')} closeLabel={t('quests.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        {loaded.status === 'loading' && (
          <ThemedText variant="body" color="textMuted">
            {t('quests.loading')}
          </ThemedText>
        )}
        {loaded.status === 'failed' && <ThemedText variant="body">{t('quests.failed')}</ThemedText>}
        {loaded.status === 'ready' && (
          <>
            <Arrive index={0}>
              {/* A night card in both themes, so what is on it takes the night's colors. */}
              <ThemeProvider scheme="dark">
                <Summary earned={earned.length} total={loaded.data.length} />
              </ThemeProvider>
            </Arrive>
            <Shelf title={t('quests.got')} achievements={earned} arriveFrom={1} />
            <Shelf
              title={t('quests.toGet')}
              note={t('quests.closestFirst')}
              achievements={pendingAchievements(loaded.data)}
              arriveFrom={1 + earned.length}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s7, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.s4, padding: space.s5, overflow: 'hidden' },
  stacked: { flexDirection: 'column' },
  words: { gap: space.s2 },
  fill: { flex: 1 },
  across: { alignSelf: 'stretch' },
  bar: { flexDirection: 'row' },
  shelf: { gap: space.s3 },
});
