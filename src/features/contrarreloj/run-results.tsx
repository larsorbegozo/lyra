import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated from 'react-native-reanimated';

import { Button } from '@/ui/button';
import { space, tabularNumbers } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { usePop } from '@/ui/use-pop';

import { CompletedPills, Pill, pillRow } from '../games/result-pills';
import { StreakBlock } from '../games/streak-block';
import type { RunResults as Results } from './use-timed-run';

interface RunResultsProps {
  results: Results;
  onDone: () => void;
  onAgain: () => void;
}

/**
 * The end of a run (design/DESIGN.md §14, Contrarreloj): the score, the record, and for a finished run the week's streak.
 * Drawn on a night screen.
 */
export function RunResults({ results, onDone, onAgain }: RunResultsProps) {
  const { score, finished, previousRecord, day, completed } = results;
  const { t, i18n } = useTranslation();
  const { style, pop } = usePop();
  const number = new Intl.NumberFormat(i18n.language);
  const newRecord = previousRecord !== undefined && score > (previousRecord ?? 0);

  useEffect(() => {
    if (newRecord) pop();
  }, [newRecord, pop]);

  return (
    <View style={styles.block}>
      <ThemedText variant="label" color="starText" accessibilityRole="header" style={styles.centered}>
        {t('contrarreloj.title')}
      </ThemedText>
      <View accessible style={styles.score}>
        <ThemedText variant="wordHero" style={[styles.centered, tabularNumbers]}>
          {number.format(score)}
        </ThemedText>
        <ThemedText variant="body" color="textMuted" style={styles.centered}>
          {t('contrarreloj.words', { count: score })}
        </ThemedText>
      </View>
      {newRecord && (
        <Animated.View style={[styles.pills, style]}>
          <Pill label={t('contrarreloj.newRecord')} color="starText" checked />
        </Animated.View>
      )}
      {!newRecord && previousRecord !== null && previousRecord !== undefined && (
        <View style={styles.pills}>
          <Pill label={t('contrarreloj.record', { score: number.format(previousRecord) })} color="primaryText" />
        </View>
      )}
      {completed !== null && (
        // Never two milestones at once: the streak's is the one that moves.
        <CompletedPills completed={completed} celebrate={day?.streak.kind !== 'milestone' && !newRecord} />
      )}
      {!finished && (
        <ThemedText variant="caption" color="textMuted" style={styles.centered}>
          {t('contrarreloj.unfinished')}
        </ThemedText>
      )}
      {day !== null && <StreakBlock day={day} />}
      <View style={styles.actions}>
        <Button variant="primary" label={t('contrarreloj.done')} onPress={onDone} />
        <Button variant="secondary" label={t('contrarreloj.again')} onPress={onAgain} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.s4 },
  centered: { textAlign: 'center' },
  score: { alignItems: 'center' },
  pills: pillRow,
  actions: { gap: space.s3, marginTop: space.s4 },
});
