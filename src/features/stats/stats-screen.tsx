import { router, Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WORD_STATES } from '@/core/learning';
import type { Share } from '@/core/stats';
import { useDatabase } from '@/features/startup/database-provider';
import { IconButton } from '@/ui/icon-button';
import { StateBadge } from '@/ui/state-badge';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { ActivityCalendar, CALENDAR_WEEKS } from './activity-calendar';
import { useStats } from './use-stats';

function Card({ title, children }: { title: string; children: ReactNode }) {
  const { colors, elevation, radius } = useTheme();
  return (
    <View style={[styles.card, elevation[1], { backgroundColor: colors.surface, borderRadius: radius.xl }]}>
      <ThemedText variant="heading" accessibilityRole="header">
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

/** One figure: a big number, what it measures, and (when it is not obvious) how it is worked out. */
function Figure({ value, label, note }: { value: string; label: string; note?: string }) {
  return (
    <View style={styles.figure}>
      <ThemedText variant="display">{value}</ThemedText>
      <ThemedText variant="bodyStrong">{label}</ThemedText>
      {note !== undefined && (
        <ThemedText variant="caption" color="textMuted">
          {note}
        </ThemedText>
      )}
    </View>
  );
}

/**
 * Stats (design/DESIGN.md §14, Profile): words by state, how often the learner is right, how often they remember a word
 * they had seen, their streak and a calendar of the last weeks. All of it is derived from the answers on this phone.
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
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <ThemedText variant="display" accessibilityRole="header" style={styles.title}>
          {t('stats.title')}
        </ThemedText>
        <IconButton icon="close" accessibilityLabel={t('stats.back')} onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        {loaded.status === 'loading' && (
          <ThemedText variant="body" color="textMuted">
            {t('stats.loading')}
          </ThemedText>
        )}
        {loaded.status === 'failed' && <ThemedText variant="body">{t('stats.failed')}</ThemedText>}
        {stats !== null && (
          <>
            <Card title={t('stats.words', { count: stats.totalWords })}>
              {WORD_STATES.map((state) => (
                <View key={state} style={styles.stateRow}>
                  <StateBadge state={state} />
                  <ThemedText variant="bodyStrong">{stats.words[state]}</ThemedText>
                </View>
              ))}
            </Card>

            {stats.answers === 0 ? (
              <ThemedText variant="body" color="textMuted">
                {t('stats.empty')}
              </ThemedText>
            ) : (
              <>
                <Card title={t('stats.answers')}>
                  <Figure
                    value={rate(stats.accuracy)}
                    label={t('stats.accuracy')}
                    note={t('stats.accuracyNote', { correct: stats.accuracy.correct, total: stats.accuracy.total })}
                  />
                  <Figure value={rate(stats.retention)} label={t('stats.retention')} note={t('stats.retentionNote')} />
                </Card>
                <Card title={t('stats.streak')}>
                  <Figure value={t('stats.days', { count: stats.streaks.current })} label={t('stats.currentStreak')} />
                  <Figure value={t('stats.days', { count: stats.streaks.best })} label={t('stats.bestStreak')} />
                </Card>
                <Card title={t('stats.activity')}>
                  <ActivityCalendar activity={stats.activity} today={stats.today} />
                  <ThemedText variant="caption" color="textMuted">
                    {t('stats.activityNote', { weeks: CALENDAR_WEEKS })}
                  </ThemedText>
                </Card>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s3,
    paddingHorizontal: screenGutter,
    paddingTop: space.s4,
  },
  title: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  card: { gap: space.s4, padding: space.s6 },
  stateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 },
  figure: { gap: space.s1 },
});
