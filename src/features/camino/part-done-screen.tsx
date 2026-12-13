import { Canvas } from '@shopify/react-native-skia';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { LYRA_ART } from '@/features/lyra/lyra-art';
import { useDatabase } from '@/features/startup/database-provider';
import { BottomSheet } from '@/ui/bottom-sheet';
import { Button } from '@/ui/button';
import { MotionSprite } from '@/ui/motion-sprite';
import { size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { loadPartDone } from './load-camino';
import type { PartDone } from './load-camino';
import { PartStars, STARS_WIDTH } from './part-stars';

const STARS_HEIGHT = 28;

/**
 * The gift of a completed part (docs/path-without-keys.md, Crossroads): its words, its stars and, when the path forks
 * here, where to go next. Choosing a way starts its first session, which is all that records the choice.
 */
export function PartDoneScreen() {
  const { part } = useLocalSearchParams<{ part: string }>();
  const { db } = useDatabase();
  const { t } = useTranslation();
  const load = useCallback(() => loadPartDone(db, part), [db, part]);
  const loaded = useFocusLoad(load, 'The completed part');
  return (
    <BottomSheet closeLabel={t('camino.closePartDone')} gap={space.s3}>
      {loaded.status === 'ready' && loaded.data !== null ? <Gift part={loaded.data} /> : null}
      {loaded.status === 'failed' ? (
        <ThemedText variant="body" color="textMuted">
          {t('camino.failed')}
        </ThemedText>
      ) : null}
    </BottomSheet>
  );
}

function Gift({ part }: { part: PartDone }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [line, ...others] = part.ways;
  return (
    <>
      <View style={styles.head} accessible accessibilityLabel={t('camino.partDoneLabel', { group: part.groupTitle, number: part.number, stars: part.stars })}>
        <MotionSprite {...LYRA_ART.resting} width={size.mascotLg} style={styles.mascot} />
        <ThemedText variant="title">{t('camino.partDone')}</ThemedText>
        <ThemedText variant="label" color="textMuted">
          {t('camino.partTitle', { group: part.groupTitle, number: part.number })}
        </ThemedText>
        <Canvas style={{ width: STARS_WIDTH, height: STARS_HEIGHT }}>
          <PartStars cx={STARS_WIDTH / 2} cy={STARS_HEIGHT / 2} count={part.stars} lit={colors.star} unlit={colors.border} />
        </Canvas>
      </View>
      {line === undefined ? null : (
        <Button
          variant="primary"
          large
          icon="arrowRight"
          label={t('camino.goOn', { group: line.groupTitle, number: line.number })}
          onPress={() => router.replace('/session')}
        />
      )}
      {others.map((way) => (
        <Button
          key={way.partId}
          variant="secondary"
          label={t('camino.switchTo', { group: way.groupTitle, number: way.number })}
          onPress={() => router.replace({ pathname: '/session', params: { part: way.partId } })}
        />
      ))}
      {part.words.map((word) => (
        <View key={word.id} style={styles.word} accessible>
          <ThemedText variant="label" style={styles.side}>
            {word.term}
          </ThemedText>
          <ThemedText variant="body" color="textMuted" style={styles.side}>
            {word.translation}
          </ThemedText>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: space.s1 },
  // The art leaves the top of its box empty.
  mascot: { marginTop: -space.s7 },
  word: { flexDirection: 'row', justifyContent: 'space-between', gap: space.s3 },
  side: { flexShrink: 1 },
});
