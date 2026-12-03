import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { AchievementMetric, QuestMetric } from '@/core/quests';
import { Flame, Icon } from '@/ui/icon';
import type { IconName } from '@/ui/icon';
import { ProgressBar } from '@/ui/progress-bar';
import { space, stackedFontScale, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { QuestSeal } from './quest-seal';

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

/** How hard a daily quest is. The hard one is the quest of the day. */
export type QuestTier = 'easy' | 'medium' | 'hard';

interface QuestCardProps {
  metric: QuestMetric | AchievementMetric;
  title: string;
  progress: number;
  target: number;
  /** What a finished card says in place of its numbers, or null while unfinished. */
  done: string | null;
  /** Daily quests only. */
  tier?: QuestTier;
  /** The progress last shown, which the card's motion starts from; without it nothing moves. */
  seen?: number;
}

function MetricIcon({ metric }: { metric: QuestMetric | AchievementMetric }) {
  const { colors } = useTheme();
  return metric === 'streak' || metric === 'studyDays' ? (
    <Flame lit={false} />
  ) : (
    <Icon name={ICONS[metric]} color={colors.primary} />
  );
}

interface HeadingProps {
  metric: QuestMetric | AchievementMetric;
  title: string;
  completed: boolean;
  /** It was already completed when last seen. */
  wasCompleted: boolean;
  /** The font is large enough that what sits side by side goes one under the other. */
  stacked: boolean;
}

/** The top of the quest of the day: its pill, then its icon on a tile, which wears the seal once done, and its title. */
function FeaturedHeading({ metric, title, completed, wasCompleted, stacked }: HeadingProps) {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  return (
    <>
      {/* At a large font the pill's words take two lines, which a full pill shape would crowd. */}
      <View style={[styles.pill, { borderRadius: stacked ? radius.lg : radius.pill, backgroundColor: colors.hintSoft }]}>
        <Icon name="stateMastered" color={colors.starText} size={size.iconXs} filled />
        <ThemedText variant="label" color="starText" style={styles.shrink}>
          {t('quests.ofTheDay')}
        </ThemedText>
      </View>
      <View style={[styles.row, stacked && styles.column]}>
        <View
          style={[
            styles.centered,
            { width: size.questTile, height: size.questTile, borderRadius: radius.lg, backgroundColor: colors.primarySoft },
          ]}
        >
          <MetricIcon metric={metric} />
          <View style={styles.corner}>
            <QuestSeal done={completed} wasDone={wasCompleted} />
          </View>
        </View>
        <ThemedText variant="title" style={!stacked && styles.fill}>
          {title}
        </ThemedText>
      </View>
    </>
  );
}

/** The top of every other card: the icon, or the seal in its place once done, the title and a daily quest's tier. */
function Heading(props: HeadingProps & { tierName: string | null }) {
  const { metric, title, completed, wasCompleted, stacked, tierName } = props;
  const tier = tierName !== null && (
    <ThemedText variant="caption" color="textMuted">
      {tierName}
    </ThemedText>
  );
  return (
    <View style={styles.row}>
      <QuestSeal done={completed} wasDone={wasCompleted} under={<MetricIcon metric={metric} />} />
      <View style={styles.fill}>
        <ThemedText variant="bodyStrong">{title}</ThemedText>
        {stacked && tier}
      </View>
      {!stacked && tier}
    </View>
  );
}

/** One quest or achievement (design/DESIGN.md §14, Misiones). Read by a screen reader as one sentence; not tappable. */
export function QuestCard({ metric, title, progress, target, done, tier, seen = progress }: QuestCardProps) {
  const { t } = useTranslation();
  const { colors, elevation, radius, size } = useTheme();
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  const featured = tier === 'hard';
  const completed = done !== null;
  const count = t('quests.count', { progress, target });
  const sentence = completed
    ? t('quests.readDone', { title, status: done })
    : t('quests.readProgress', { title, progress, target });
  const tierName = tier ? t(`quests.tier.${tier}`) : null;
  let label = sentence;
  if (featured) label = t('quests.readOfTheDay', { sentence });
  else if (tierName !== null) label = t('quests.readTier', { sentence, tier: tierName });
  const heading = { metric, title, completed, wasCompleted: seen >= target, stacked };
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[
        styles.card,
        elevation[1],
        { backgroundColor: colors.surface, borderRadius: radius.xl },
        featured && [styles.featured, { borderWidth: size.questBorder, borderColor: colors.star }],
      ]}
    >
      {featured ? <FeaturedHeading {...heading} /> : <Heading {...heading} tierName={tierName} />}
      <View style={[styles.row, styles.wrap]}>
        <View style={styles.bar}>
          <ProgressBar
            progress={progress / target}
            from={seen / target}
            tone={completed ? 'star' : 'primary'}
            tall={featured}
            accessibilityLabel={count}
          />
        </View>
        <ThemedText variant="label" color={completed ? 'starText' : 'textMuted'} style={styles.count}>
          {done ?? count}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.s3, padding: space.s4 },
  featured: { padding: space.s5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  wrap: { flexWrap: 'wrap' },
  /** The quest of the day at a large font: its tile goes above its title. */
  column: { flexDirection: 'column', alignItems: 'flex-start' },
  fill: { flex: 1 },
  shrink: { flexShrink: 1 },
  centered: { alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', right: -space.s2, bottom: -space.s2 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.s2,
    paddingHorizontal: space.s3,
    paddingVertical: space.s1,
  },
  /** The bar keeps this much width: a longer "Conseguido el…" at a large font moves under it. */
  bar: { flexGrow: 1, flexDirection: 'row', minWidth: space.s10 * 2 },
  count: { fontVariant: ['tabular-nums'] },
});
