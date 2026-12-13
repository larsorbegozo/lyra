import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import bubble from '../../../assets/home/topics/bubble.png';
import type { AchievementMetric, QuestMetric } from '@/core/quests';
import { formatDay, parseLocalDate } from '@/features/vocabulary/format-date';
import { MotionSprite } from '@/ui/motion-sprite';
import type { MotionArt } from '@/ui/motion-sprite';
import { PACK_ICONS } from '@/ui/pack-icons';
import { ProgressBar } from '@/ui/progress-bar';
import { invisible, paper, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { QuestSeal } from './quest-seal';

// The motion pack's icons; the words learned take Inicio's pixel speech bubbles, which does not move.
const ICONS: Record<QuestMetric | AchievementMetric, MotionArt> = {
  sessions: PACK_ICONS.book,
  newWords: PACK_ICONS.book,
  games: PACK_ICONS.dumbbell,
  rightAnswers: PACK_ICONS.dumbbell,
  statesUp: PACK_ICONS.target,
  studyDays: PACK_ICONS.flame,
  streak: PACK_ICONS.flame,
  partsFinished: PACK_ICONS.stairs,
  wordsLearned: { moving: bubble, still: bubble },
  wholeParts: PACK_ICONS.trophy,
};

interface QuestCardProps {
  metric: QuestMetric | AchievementMetric;
  title: string;
  progress: number;
  target: number;
  completed: boolean;
  /** The progress last shown, which the row's motion starts from. */
  seen: number;
  /** An earned achievement's day (local date): it is written where the bar was. */
  earnedOn?: string | null;
}

/** One quest or achievement, a row of the cream card (design/DESIGN.md §14, Misiones). Read as one sentence; not tappable. */
export function QuestCard({ metric, title, progress, target, completed, seen, earnedOn }: QuestCardProps) {
  const { t, i18n } = useTranslation();
  const { colors, radius, size } = useTheme();
  const count = t('quests.count', { progress, target });
  const date = earnedOn ? formatDay(i18n.language, parseLocalDate(earnedOn)) : null;
  let label = t('quests.readProgress', { title, progress, target });
  if (date !== null) label = t('quests.readEarned', { title, date });
  else if (completed) label = t('quests.readDone', { title, status: t('quests.done') });
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[
        styles.row,
        styles.card,
        { borderRadius: radius.lg, backgroundColor: completed ? colors.correctSoft : invisible(colors.correctSoft) },
      ]}
    >
      <QuestSeal
        done={completed}
        wasDone={seen >= target}
        under={
          <View
            style={{
              width: size.questSeal,
              height: size.questSeal,
              borderRadius: radius.pill,
              borderWidth: size.questBorder,
              borderColor: paper.lip,
            }}
          />
        }
      />
      <View
        style={[
          styles.tile,
          { width: size.questTile, height: size.questTile, borderRadius: radius.lg, backgroundColor: colors.primarySoft },
        ]}
      >
        <MotionSprite {...ICONS[metric]} width={size.iconLg} />
      </View>
      <View style={styles.fill}>
        <ThemedText variant="bodyStrong">{title}</ThemedText>
        {date !== null ? (
          <ThemedText variant="caption" color="correct">
            {t('quests.earnedOn', { date })}
          </ThemedText>
        ) : (
          <View style={[styles.row, styles.wrap]}>
            <View style={styles.bar}>
              <ProgressBar
                progress={progress / target}
                from={seen / target}
                tone={completed ? 'correct' : 'primary'}
                track={paper.track}
                accessibilityLabel={count}
              />
            </View>
            <ThemedText variant="label" color="textMuted" style={styles.count}>
              {count}
            </ThemedText>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.s2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  wrap: { flexWrap: 'wrap' },
  tile: { alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1, gap: space.s1 },
  /** The bar keeps this much width: at a large font the count moves under it. */
  bar: { flexGrow: 1, flexDirection: 'row', minWidth: space.s10 * 2 },
  count: { fontVariant: ['tabular-nums'] },
});
