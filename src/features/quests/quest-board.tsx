import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ProgressBar } from '@/ui/progress-bar';
import { gameRaised, paper, space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { QuestCard } from './quest-card';
import type { ShownQuest } from './quests-seen';
import { questTitle } from './titles';

interface QuestBoardProps {
  title: string;
  /** When the next quests come. */
  renewal: string;
  quests: readonly ShownQuest[];
}

/** The day's or the week's quests in their framed box: how many are done, then a cream card with a row each. */
export function QuestBoard({ title, renewal, quests }: QuestBoardProps) {
  const { t } = useTranslation();
  const { radius, size } = useTheme();
  const done = quests.filter(({ quest }) => quest.completedOn !== null).length;
  const count = t('quests.count', { progress: done, target: quests.length });
  return (
    <View style={[styles.box, { borderRadius: radius.xl, borderWidth: size.questBorder, borderColor: gameRaised.panel.edge }]}>
      <View style={styles.header}>
        <ThemedText variant="bodyStrong" accessibilityRole="header">
          {title}
        </ThemedText>
        <ThemedText variant="bodyStrong" style={styles.count}>
          {count}
        </ThemedText>
      </View>
      <View style={styles.bar}>
        <ProgressBar progress={done / Math.max(1, quests.length)} tone="primary" track={gameRaised.idle.face[1]} accessibilityLabel={`${title}, ${count}`} />
      </View>
      <ThemedText variant="caption" color="textMuted">
        {renewal}
      </ThemedText>
      {/* Cream paper on the night, so what is written on it takes the light theme's colors. */}
      <ThemeProvider scheme="light">
        <View style={[styles.card, { borderRadius: radius.lg, backgroundColor: paper.face }]}>
          {quests.map(({ quest, key, seen }) => (
            <QuestCard
              key={key}
              seen={seen}
              metric={quest.metric}
              title={questTitle(t, quest)}
              progress={quest.progress}
              target={quest.target}
              completed={quest.completedOn !== null}
            />
          ))}
        </View>
      </ThemeProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.s2, padding: space.s3 },
  header: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: space.s3 },
  bar: { flexDirection: 'row' },
  card: { gap: space.s1, padding: space.s2 },
  count: { fontVariant: ['tabular-nums'] },
});
