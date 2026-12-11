import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeScreen } from '@/features/home/home-screen';
import { Button } from '@/ui/button';
import { screenGutter, space } from '@/ui/theme';

/**
 * What Inicio held before the Camino took its place (the Aprender card, Repaso, Contrarreloj, the goal and the chips),
 * opened over it. It has no tab bar, so it brings its own way back.
 */
export function PanelScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <HomeScreen />
      <View style={[styles.back, { bottom: insets.bottom + space.s4 }]}>
        <Button variant="secondary" icon="chevronLeft" label={t('camino.back')} onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  back: { position: 'absolute', left: screenGutter, right: screenGutter },
});
