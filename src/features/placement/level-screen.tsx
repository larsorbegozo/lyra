import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/ui/button';
import { Card } from '@/ui/card';
import { ProfilePage } from '@/ui/profile-page';
import { screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { PlacementScreen } from './placement-screen';

/**
 * Nivel (design/DESIGN.md §14, "Prueba de nivel"): the way to take the test again. A test only ever opens parts, so
 * there is nothing else to move. `?start=test` opens straight on the test.
 */
export function LevelScreen() {
  const { start } = useLocalSearchParams<{ start?: string }>();
  const [testing, setTesting] = useState(start === 'test');
  const overview = useCallback(() => setTesting(false), []);

  // Android back leaves the test before it leaves the screen.
  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!testing) return false;
        overview();
        return true;
      });
      return () => back.remove();
    }, [testing, overview]),
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      {testing ? (
        <PlacementScreen onBack={overview} onFromZero={overview} onPlaced={() => undefined} onContinue={overview} />
      ) : (
        <Overview onTest={() => setTesting(true)} />
      )}
    </>
  );
}

function Overview({ onTest }: { onTest: () => void }) {
  const { t } = useTranslation();
  return (
    <ProfilePage title={t('level.title')} closeLabel={t('level.back')} onClose={() => router.back()} contentStyle={styles.content}>
      <Card>
        <ThemedText variant="body">{t('level.note')}</ThemedText>
        <Button variant="secondary" label={t('level.retake')} onPress={onTest} />
      </Card>
    </ProfilePage>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingVertical: space.s4 },
});
