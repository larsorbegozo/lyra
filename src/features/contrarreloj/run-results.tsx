import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import type { Completed } from '@/core/quests';
import { achievementTitle, questTitle } from '@/features/quests/titles';
import { formatWeekday, parseLocalDate } from '@/features/vocabulary/format-date';
import { Button } from '@/ui/button';
import { MotionSprite } from '@/ui/motion-sprite';
import { PixelDigits } from '@/ui/pixel-digits';
import { duration, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { WeekStrip } from '@/ui/week-strip';

import trophy from '../../../assets/achievements/trophy.png';
import check from '../../../assets/words/group/complete.png';
import type { DayResult } from '../games/day-result';
import { ownLine } from '../games/streak-line';
import { LYRA_RESULTS } from './art';
import type { RunResults as Results } from './use-timed-run';

/** How many times the score changes on its way up: a few steps over `durationCountUp`, never one render per frame. */
const COUNT_STEPS = 12;
/** The wait between one thing arriving and the next. */
const STAGGER_MS = 150;

/** `value`, reached from 0 in a few steps. At once with reduce motion. */
function useCountUp(value: number): number {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(reduceMotion ? COUNT_STEPS : 0);
  useEffect(() => {
    if (step >= COUNT_STEPS) return;
    const timer = setTimeout(() => setStep(step + 1), duration.countUp / COUNT_STEPS);
    return () => clearTimeout(timer);
  }, [step]);
  return Math.round((value * step) / COUNT_STEPS);
}

/** When the thing at `order` comes in: after the score has counted up, each a moment after the one before. */
const arrivalMs = (order: number) => duration.countUp + order * STAGGER_MS;

function Arriving({ order, children }: { order: number; children: ReactNode }) {
  return <Animated.View entering={FadeInDown.delay(arrivalMs(order)).duration(duration.base)}>{children}</Animated.View>;
}

function Panel({ children, label }: { children: ReactNode; label?: string }) {
  const { radius, raised } = useTheme();
  return (
    <View accessible accessibilityLabel={label} style={[styles.panel, { borderRadius: radius.lg }, raised?.panel]}>
      {children}
    </View>
  );
}

/** Never claimed when the old record could not be read. */
const beatsRecord = ({ score, previousRecord }: Pick<Results, 'score' | 'previousRecord'>): boolean =>
  previousRecord !== undefined && score > (previousRecord ?? 0);

/** How the score stands against the record. Nothing when there is nothing to compare or the record could not be read. */
function RecordBadge({ score, previousRecord }: Pick<Results, 'score' | 'previousRecord'>) {
  const { t, i18n } = useTranslation();
  if (previousRecord === undefined) return null;
  let label: string;
  if (beatsRecord({ score, previousRecord })) label = t(previousRecord === null ? 'contrarreloj.firstRecord' : 'contrarreloj.newRecord');
  else if (previousRecord !== null) label = t('contrarreloj.yourRecord', { score: new Intl.NumberFormat(i18n.language).format(previousRecord) });
  else return null;
  return (
    <Arriving order={0}>
      <View style={styles.badge}>
        <Image source={trophy} style={styles.trophy} />
        <ThemedText variant="label" color="starText" style={styles.shrink}>
          {label}
        </ThemedText>
      </View>
    </Arriving>
  );
}

function RewardRow({ icon, kind, title, wide = false }: { icon: number; kind: string; title: string; wide?: boolean }) {
  return (
    <View style={styles.reward}>
      <View style={styles.rewardIcon}>
        <Image source={icon} style={wide ? styles.rewardTrophy : styles.rewardCheck} />
      </View>
      <View style={styles.rewardText}>
        <ThemedText variant="caption" color="starText">
          {kind}
        </ThemedText>
        <ThemedText variant="label">{title}</ThemedText>
      </View>
    </View>
  );
}

function Rewards({ completed: { quests, achievements } }: { completed: Completed }) {
  const { t } = useTranslation();
  const [quest] = quests;
  const [achievement] = achievements;
  const parts = [
    quest && { icon: check, kind: t('contrarreloj.questDone', { count: quests.length }), title: questTitle(t, quest) },
    achievement && { icon: trophy, wide: true, kind: t('contrarreloj.achievementDone', { count: achievements.length }), title: achievementTitle(t, achievement) },
  ].filter((part) => part !== undefined);
  return (
    <Panel label={parts.map(({ kind, title }) => `${kind}: ${title}`).join('. ')}>
      {parts.map((part) => (
        <RewardRow key={part.kind} {...part} />
      ))}
    </Panel>
  );
}

/** The week of the run's day, under the streak in words. Today's flame lights once everything has arrived. */
function StreakCard({ day: { streak, week }, order }: { day: DayResult; order: number }) {
  const { t, i18n } = useTranslation();
  const format = (date: string, width: 'narrow' | 'long') => formatWeekday(i18n.language, parseLocalDate(date), width);
  const own = ownLine(streak, t);
  const counted = week.filter((entry) => entry.status === 'counted');
  return (
    <Panel label={t('study.streakSummary', { streak: own ?? t('study.streakSpoken', { count: streak.days }), days: counted.map((entry) => format(entry.date, 'long')).join(', ') })}>
      <ThemedText variant="bodyStrong" color={streak.kind === 'milestone' ? 'primaryText' : 'starText'} style={styles.centered}>
        {own ?? t('contrarreloj.streakTitle', { count: streak.days })}
      </ThemedText>
      <WeekStrip
        // A finished run has just counted its day, so the last counted day is today.
        today={counted.at(-1)?.date}
        lightAfterMs={arrivalMs(order + 1) + duration.base}
        days={week.map((entry) => ({ key: entry.date, initial: format(entry.date, 'narrow'), status: entry.status, streak: entry.streak }))}
      />
    </Panel>
  );
}

function artFor(results: Results) {
  if (!results.finished) return LYRA_RESULTS.curious;
  if (results.day?.streak.kind === 'milestone') return LYRA_RESULTS.love;
  if (beatsRecord(results)) return LYRA_RESULTS.celebrating;
  return LYRA_RESULTS.happy;
}

interface RunResultsProps {
  results: Results;
  onDone: () => void;
  onAgain: () => void;
}

/**
 * The end of a run (design/DESIGN.md §14, Contrarreloj): Lyra, the score counting up, the record, what the run completed
 * and the week's streak. Drawn on the racetrack.
 */
export function RunResults({ results, onDone, onAgain }: RunResultsProps) {
  const { score, finished, previousRecord, day, completed } = results;
  const { t, i18n } = useTranslation();
  const shown = useCountUp(score);
  const rewards = completed !== null && completed.quests.length + completed.achievements.length > 0 ? completed : null;
  // With both cards on screen, Lyra steps beside the number to make room for them.
  const compact = rewards !== null && day !== null;
  const words = t('contrarreloj.words', { count: score });

  return (
    <View style={styles.block}>
      <ThemedText variant="caption" color="primaryText" accessibilityRole="header" style={styles.label}>
        {t('contrarreloj.title')}
      </ThemedText>
      <View style={[styles.hero, compact && styles.compact]}>
        <MotionSprite {...artFor(results)} width={compact ? LYRA_COMPACT : LYRA_SIZE} />
        <View accessible accessibilityLabel={`${new Intl.NumberFormat(i18n.language).format(score)} ${words}`} style={styles.score}>
          <PixelDigits value={String(shown)} cell={DIGIT_CELL} />
          <ThemedText variant="heading" style={styles.centered}>
            {words}
          </ThemedText>
        </View>
      </View>
      {finished ? (
        <RecordBadge score={score} previousRecord={previousRecord} />
      ) : (
        <Arriving order={0}>
          <Panel>
            <ThemedText variant="bodyStrong" style={styles.centered}>
              {t('contrarreloj.unfinishedTitle')}
            </ThemedText>
            <ThemedText variant="label" color="textMuted" style={styles.centered}>
              {t('contrarreloj.unfinishedBody')}
            </ThemedText>
          </Panel>
        </Arriving>
      )}
      {rewards !== null && (
        <Arriving order={1}>
          <Rewards completed={rewards} />
        </Arriving>
      )}
      {day !== null && (
        <Arriving order={rewards === null ? 1 : 2}>
          <StreakCard day={day} order={rewards === null ? 1 : 2} />
        </Arriving>
      )}
      <View style={styles.actions}>
        <Button variant="primary" large label={t('contrarreloj.done')} onPress={onDone} />
        <Button variant="secondary" label={t('contrarreloj.again')} onPress={onAgain} />
      </View>
    </View>
  );
}

const LYRA_SIZE = 168;
const LYRA_COMPACT = 140;
const DIGIT_CELL = 10;

const styles = StyleSheet.create({
  block: { gap: space.s4 },
  centered: { textAlign: 'center' },
  label: { textAlign: 'center', textTransform: 'uppercase', letterSpacing: 2 },
  hero: { alignItems: 'center', gap: space.s2 },
  compact: { flexDirection: 'row', justifyContent: 'center', gap: space.s3 },
  score: { alignItems: 'center', gap: space.s1 },
  badge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s2 },
  trophy: { width: 52, height: 28 },
  shrink: { flexShrink: 1 },
  panel: { gap: space.s3, padding: space.s4 },
  reward: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  rewardIcon: { width: space.s8, alignItems: 'center' },
  rewardCheck: { width: space.s7, height: space.s7 },
  rewardTrophy: { width: space.s8, height: space.s6 },
  rewardText: { flex: 1 },
  actions: { gap: space.s3, marginTop: space.s2 },
});
