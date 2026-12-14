import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Share } from '@/core/stats';
import { useDatabase } from '@/features/startup/database-provider';
import { Twinkle } from '@/ui/ambient-art';
import { Arrive } from '@/ui/arrive';
import { homeArt } from '@/ui/home-art';
import type { Art } from '@/ui/home-art';
import { MotionSprite } from '@/ui/motion-sprite';
import { statsArt } from '@/ui/profile-art';
import { ProfilePage } from '@/ui/profile-page';
import { profileStats, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { useLoop } from '@/ui/use-loop';

import { useStats } from './use-stats';
import { WeekCard } from './week-card';
import { WordsCard } from './words-card';

/** At least this wide, in dp, so at large text sizes the two figures stack instead of squeezing. */
const FIGURE_BASIS = 140;

interface FigureProps {
  value: string;
  label: string;
  note: string;
  art: Art;
}

/** One figure on its own card: a big number, its picture, what it measures and how it is worked out. */
function Figure({ value, label, note, art }: FigureProps) {
  const { colors, elevation, radius } = useTheme();
  return (
    <View
      accessible
      style={[styles.figure, elevation[1], { backgroundColor: colors.surface, borderRadius: radius.xl }]}
    >
      <View style={styles.figureTop}>
        <ThemedText variant="display">{value}</ThemedText>
        <Image source={art.source} style={{ width: art.width, height: art.height }} />
      </View>
      <ThemedText variant="bodyStrong">{label}</ThemedText>
      <ThemedText variant="caption" color="textMuted">
        {note}
      </ThemedText>
    </View>
  );
}

/** The streak on a card of its own color, with a big flame. */
function StreakCard({ current, best }: { current: number; best: number }) {
  const { t } = useTranslation();
  const { elevation, radius } = useTheme();
  const sparkle = useLoop(1600);
  return (
    <View
      accessible
      // After the elevation, which brings the plain card's surface.
      style={[styles.streak, elevation[1], { backgroundColor: profileStats.streakCard, borderRadius: radius.xl }]}
    >
      <View style={styles.streakText}>
        <ThemedText variant="bodyStrong" accessibilityRole="header">
          {t('stats.streak')}
        </ThemedText>
        <ThemedText variant="display">{t('stats.days', { count: current })}</ThemedText>
        <ThemedText variant="bodyStrong" style={styles.best}>
          {t('stats.bestStreak', { count: best })}
        </ThemedText>
      </View>
      <View style={styles.flame}>
        <MotionSprite
          moving={statsArt.streak.moving}
          still={statsArt.streak.source}
          width={statsArt.streak.width}
          style={styles.flameArt}
        />
        <Twinkle time={sparkle} cycles={1} low={0.12} style={styles.sparkles}>
          <Image source={statsArt.sparkles.source} style={statsArt.sparkles} />
        </Twinkle>
      </View>
    </View>
  );
}

/**
 * Stats (design/DESIGN.md §14, Profile): the streak, this week's answers, how often the learner is right and remembers a
 * word they had seen, and the words they know. All of it is derived from the answers on this phone.
 */
export function StatsScreen() {
  const { t, i18n } = useTranslation();
  const { db } = useDatabase();
  const loaded = useStats(db);
  const stats = loaded.status === 'ready' ? loaded.data : null;

  const percent = new Intl.NumberFormat(i18n.language, { style: 'percent', maximumFractionDigits: 0 });
  const rate = (share: Share) => (share.rate === null ? t('stats.noData') : percent.format(share.rate));

  return (
    <ProfilePage title={t('stats.title')} closeLabel={t('stats.back')} onClose={() => router.back()} contentStyle={styles.content}>
      {loaded.status === 'loading' && (
        <ThemedText variant="body" color="textMuted">
          {t('stats.loading')}
        </ThemedText>
      )}
      {loaded.status === 'failed' && <ThemedText variant="body">{t('stats.failed')}</ThemedText>}
      {stats !== null && (
        <>
          {stats.answers === 0 ? (
            <Arrive index={0}>
              <ThemedText variant="body" color="textMuted">
                {t('stats.empty')}
              </ThemedText>
            </Arrive>
          ) : (
            <>
              <Arrive index={0}>
                <StreakCard current={stats.streaks.current} best={stats.streaks.best} />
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
                    art={statsArt.target}
                  />
                  <Figure value={rate(stats.retention)} label={t('stats.retention')} note={t('stats.retentionNote')} art={homeArt.book} />
                </View>
              </Arrive>
            </>
          )}
          <Arrive index={stats.answers === 0 ? 1 : 3}>
            <WordsCard words={stats.words} />
          </Arrive>
        </>
      )}
    </ProfilePage>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  figures: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s4 },
  figure: { flexGrow: 1, flexBasis: FIGURE_BASIS, gap: space.s1, padding: space.s4 },
  figureTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s2 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: space.s3, padding: space.s6 },
  streakText: { flex: 1, gap: space.s1 },
  best: { color: profileStats.gold },
  flame: { width: 96, height: 92 },
  flameArt: { position: 'absolute', left: 0, bottom: 0 },
  sparkles: { position: 'absolute', top: 0, right: 0 },
});
