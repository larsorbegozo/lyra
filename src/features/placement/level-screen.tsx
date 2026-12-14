import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler } from 'react-native';

import { LevelIntro } from './level-intro';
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
        <LevelIntro onTest={() => setTesting(true)} />
      )}
    </>
  );
}
