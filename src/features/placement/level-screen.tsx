import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { ScreenHeader } from '@/ui/screen-header';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { ChapterPicker } from './chapter-picker';
import { PlacementScreen } from './placement-screen';
import { loadStartPoint, startFromZero } from './start-point';

type Mode = 'overview' | 'test' | 'chapters';

/**
 * Nivel (design/DESIGN.md §14, "Prueba de nivel"): where teaching starts, and three ways to move it. Moving it only
 * changes words never answered. `?start=test` opens straight on the test.
 */
export function LevelScreen() {
  const { start } = useLocalSearchParams<{ start?: string }>();
  const [mode, setMode] = useState<Mode>(start === 'test' ? 'test' : 'overview');
  const overview = useCallback(() => setMode('overview'), []);

  // Android back leaves the test or the list before it leaves the screen.
  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        if (mode === 'overview') return false;
        overview();
        return true;
      });
      return () => back.remove();
    }, [mode, overview]),
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      {mode === 'overview' && <Overview onTest={() => setMode('test')} onChapters={() => setMode('chapters')} />}
      {mode === 'test' && <Test onDone={overview} />}
      {mode === 'chapters' && <ChapterPicker onBack={overview} onChosen={overview} />}
    </>
  );
}

function Test({ onDone }: { onDone: () => void }) {
  const { db } = useDatabase();
  const fromZero = () => {
    startFromZero(db, new Date()).then(onDone, (error: unknown) => {
      console.error('The start point could not be moved.', error);
      onDone();
    });
  };
  return (
    <PlacementScreen onBack={onDone} onFromZero={fromZero} onPlaced={() => undefined} onContinue={onDone} />
  );
}

function Overview({ onTest, onChapters }: { onTest: () => void; onChapters: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const [failed, setFailed] = useState(false);
  // Counts the moves made here, so the start point is read again after one.
  const [moves, setMoves] = useState(0);
  const load = useCallback(async () => ({ moves, point: await loadStartPoint(db) }), [db, moves]);
  const loaded = useFocusLoad(load, 'The start point');
  const point = loaded.status === 'ready' ? loaded.data.point : null;

  const fromZero = () => {
    startFromZero(db, new Date()).then(
      () => setMoves((n) => n + 1),
      (error: unknown) => {
        console.error('The start point could not be moved.', error);
        setFailed(true);
      },
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader title={t('level.title')} closeLabel={t('level.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        {(failed || loaded.status === 'failed') && <ThemedText variant="body">{t('level.failed')}</ThemedText>}
        {point !== null && (
          <>
            <View style={styles.point}>
              <ThemedText variant="heading">{t('placement.startsAt', { chapter: point.title })}</ThemedText>
              <ThemedText variant="body" color="textMuted">
                {t('sky.chapter', { current: point.index + 1, total: point.chapters })}
              </ThemedText>
            </View>
            <Button variant="secondary" label={t('level.retake')} onPress={onTest} />
            <Button variant="secondary" label={t('level.choose')} onPress={onChapters} />
            <Button variant="ghost" label={t('level.fromZero')} onPress={fromZero} />
            <ThemedText variant="body" color="textMuted">
              {t('level.note')}
            </ThemedText>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingVertical: space.s4 },
  point: { gap: space.s1 },
});
