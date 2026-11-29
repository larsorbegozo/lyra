import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { AchievementMetric, QuestMetric } from '@/core/quests';
import { Flame, Icon } from '@/ui/icon';
import type { IconName } from '@/ui/icon';
import { ProgressBar } from '@/ui/progress-bar';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** The streak's metrics wear its flame; the others borrow an icon the app already draws. */
const ICONS: Record<Exclude<QuestMetric | AchievementMetric, 'streak' | 'studyDays'>, IconName> = {
  rightAnswers: 'check',
  sessions: 'book',
  newWords: 'stateLearning',
  statesUp: 'stateFamiliar',
  games: 'target',
  partsFinished: 'key',
  wordsLearned: 'stateMastered',
  wholeParts: 'trophy',
};

interface QuestCardProps {
  metric: QuestMetric | AchievementMetric;
  title: string;
  progress: number;
  target: number;
  /** What a finished card says in place of its numbers, or null while unfinished. */
  done: string | null;
}

/** One quest or achievement (design/DESIGN.md §14, Misiones). Read by a screen reader as one sentence; not tappable. */
export function QuestCard({ metric, title, progress, target, done }: QuestCardProps) {
  const { t } = useTranslation();
  const { colors, elevation, radius } = useTheme();
  const count = t('quests.count', { progress, target });
  return (
    <View
      accessible
      accessibilityLabel={
        done === null
          ? t('quests.readProgress', { title, progress, target })
          : t('quests.readDone', { title, status: done })
      }
      style={[styles.card, elevation[1], { backgroundColor: colors.surface, borderRadius: radius.xl }]}
    >
      <View style={styles.row}>
        {metric === 'streak' || metric === 'studyDays' ? (
          <Flame lit={done !== null} />
        ) : (
          <Icon name={ICONS[metric]} color={done === null ? colors.primary : colors.starText} />
        )}
        <ThemedText variant="bodyStrong" style={styles.title}>
          {title}
        </ThemedText>
      </View>
      <View style={styles.row}>
        <ProgressBar progress={progress / target} tone="primary" accessibilityLabel={count} />
        <ThemedText variant="label" color="textMuted" style={styles.count}>
          {count}
        </ThemedText>
      </View>
      {done !== null && (
        <View style={styles.row}>
          <Icon name="check" color={colors.starText} />
          <ThemedText variant="label" color="starText" style={styles.title}>
            {done}
          </ThemedText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.s3, padding: space.s4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  title: { flex: 1 },
  count: { fontVariant: ['tabular-nums'] },
});
