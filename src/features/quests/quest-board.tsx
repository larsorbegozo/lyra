import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ProgressBar } from '@/ui/progress-bar';
import { gameRaised, paper, space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

interface QuestBoardProps {
  title: string;
  done: number;
  total: number;
  /** The bar's color: gold for the achievements. */
  tone?: 'primary' | 'star';
  /** When the next quests come. */
  renewal?: string;
  /** The rows of the cream card. */
  children: ReactNode;
}

/** The framed box of a tab of Misiones: how many are done, then a cream card with a row each. */
export function QuestBoard({ title, done, total, tone = 'primary', renewal, children }: QuestBoardProps) {
  const { t } = useTranslation();
  const { radius, size } = useTheme();
  const count = t('quests.count', { progress: done, target: total });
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
        <ProgressBar
          progress={done / Math.max(1, total)}
          tone={tone}
          track={gameRaised.idle.face[1]}
          accessibilityLabel={`${title}, ${count}`}
        />
      </View>
      {renewal !== undefined && (
        <ThemedText variant="caption" color="textMuted">
          {renewal}
        </ThemedText>
      )}
      {/* Cream paper on the night, so what is written on it takes the light theme's colors. */}
      <ThemeProvider scheme="light">
        <View style={[styles.card, { borderRadius: radius.lg, backgroundColor: paper.face }]}>{children}</View>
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
