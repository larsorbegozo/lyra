import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { QuestMetric } from '@/core/quests';
import { MotionSprite } from '@/ui/motion-sprite';
import { PACK_ICONS } from '@/ui/pack-icons';
import { ProgressBar } from '@/ui/progress-bar';
import { invisible, paper, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { QuestSeal } from './quest-seal';

const ICONS: Record<QuestMetric, keyof typeof PACK_ICONS> = {
  sessions: 'book',
  newWords: 'book',
  games: 'dumbbell',
  rightAnswers: 'dumbbell',
  statesUp: 'target',
  studyDays: 'flame',
  partsFinished: 'trophy',
};

interface QuestCardProps {
  metric: QuestMetric;
  title: string;
  progress: number;
  target: number;
  completed: boolean;
  /** The progress last shown, which the row's motion starts from. */
  seen: number;
}

/** One quest, a row of the cream card (design/DESIGN.md §14, Misiones). Read as one sentence; not tappable. */
export function QuestCard({ metric, title, progress, target, completed, seen }: QuestCardProps) {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  const count = t('quests.count', { progress, target });
  const label = completed
    ? t('quests.readDone', { title, status: t('quests.done') })
    : t('quests.readProgress', { title, progress, target });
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
        <MotionSprite {...PACK_ICONS[ICONS[metric]]} width={size.iconLg} />
      </View>
      <View style={styles.fill}>
        <ThemedText variant="bodyStrong">{title}</ThemedText>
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
