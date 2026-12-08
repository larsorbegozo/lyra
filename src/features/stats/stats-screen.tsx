import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Share } from '@/core/stats';
import { useDatabase } from '@/features/startup/database-provider';
import { Arrive } from '@/ui/arrive';
import { Card } from '@/ui/card';
import { ScreenHeader } from '@/ui/screen-header';
import { Flame } from '@/ui/icon';
import { screenGutter, size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { useStats } from './use-stats';
import { WeekCard } from './week-card';
import { WordsCard } from './words-card';

/** At least this wide, in dp, so at large text sizes the two figures stack instead of squeezing. */
const FIGURE_BASIS = 140;

/** One figure on its own card: a big number, what it measures and how it is worked out. */
function Figure({ value, label, note }: { value: string; label: string; note: string }) {
  const { colors, elevation, radius } = useTheme();
  return (
    <View
      accessible
      style={[styles.figure, elevation[1], { backgroundColor: colors.surface, borderRadius: radius.xl }]}
    >
      <ThemedText variant="display">{value}</ThemedText>
      <ThemedText variant="bodyStrong">{label}</ThemedText>
      <ThemedText variant="caption" color="textMuted">
        {note}
      </ThemedText>
    </View>
  );
}

/**
 * Stats (design/DESIGN.md §14, Profile): the streak, this week's answers, how often the learner is right and remembers a
 * word they had seen, and the words they know. All of it is derived from the answers on this phone.
 */
export function StatsScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const loaded = useStats(db);
  const stats = loaded.status === 'ready' ? loaded.data : null;

  const percent = new Intl.NumberFormat(i18n.language, { style: 'percent', maximumFractionDigits: 0 });
  const rate = (share: Share) => (share.rate === null ? t('stats.noData') : percent.format(share.rate));

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader title={t('stats.title')} closeLabel={t('stats.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        {loaded.status === 'loading' && (
          <ThemedText variant="body" color="textMuted">
            {t('stats.loading')}
          </ThemedText>
        )}
        {loaded.status === 'failed' && <ThemedText variant="body">{t('stats.failed')}</ThemedText>}
        {stats !== null && (
          <>
            {stats.answers === 0 ? (
              <>
                <Arrive index={0}>
                  <ThemedText variant="body" color="textMuted">
                    {t('stats.empty')}
                  </ThemedText>
                </Arrive>
                <Arrive index={1}>
                  <WordsCard words={stats.words} />
                </Arrive>
              </>
            ) : (
              <>
                <Arrive index={0}>
                  <Card title={t('stats.streak')}>
                    <View accessible style={styles.streak}>
                      <View style={styles.streakText}>
                        <ThemedText variant="display">{t('stats.days', { count: stats.streaks.current })}</ThemedText>
                        <ThemedText variant="body" color="textMuted">
                          {t('stats.bestStreak', { count: stats.streaks.best })}
                        </ThemedText>
                      </View>
                      <Flame lit={stats.streaks.current > 0} size={size.iconLg} />
                    </View>
                  </Card>
                </Arrive>
                <Arrive index={1}>
                  <WeekCard activity={stats.activity} today={stats.today} />
                </Arrive>
                <Arrive index={2}>
                  <View style={styles.figures}>
                    <Figure
                      value={rate(stats.accuracy)}
                      label={t('stats.accuracy')}
                      note={t('stats.accuracyNote', { correct: stats.accuracy.correct, total: stats.accuracy.total })}
                    />
                    <Figure value={rate(stats.retention)} label={t('stats.retention')} note={t('stats.retentionNote')} />
                  </View>
                </Arrive>
                <Arrive index={3}>
                  <WordsCard words={stats.words} />
                </Arrive>
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  figures: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s4 },
  figure: { flexGrow: 1, flexBasis: FIGURE_BASIS, gap: space.s1, padding: space.s4 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  streakText: { flex: 1, gap: space.s1 },
});
