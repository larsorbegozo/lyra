import { Canvas, Circle, Group, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { shade } from './camino-geometry';

export const FOG_HEIGHT = 300;

/** The next zone, hidden: a fog band with a lock and no names. It is the list's header, drawn once. */
export function CaminoFog({ width }: { width: number }) {
  const { t } = useTranslation();
  const { colors, category } = useTheme();
  const fog = shade(category.violet.fill, 0.4);
  const height = FOG_HEIGHT;
  return (
    <View style={{ height }} accessible accessibilityLabel={t('camino.fogLabel')}>
      <Canvas style={{ position: 'absolute', top: 0, left: 0, width, height }} pointerEvents="none">
        <Rect x={0} y={0} width={width} height={height}>
          <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={[fog, `${fog}ee`, `${fog}00`]} positions={[0, 0.55, 1]} />
        </Rect>
        <Group transform={[{ translateX: width / 2 }, { translateY: 96 }]}>
          <Circle cx={0} cy={0} r={30} color={colors.starlight} opacity={0.9} />
          <RoundedRect x={-11} y={-4} width={22} height={17} r={3} color={fog} />
          <Path path="M-6 -4 V-9 A6 6 0 0 1 6 -9 V-4" color={fog} style="stroke" strokeWidth={3} />
        </Group>
      </Canvas>
      <ThemedText variant="label" style={[styles.text, { color: colors.starlight }]}>
        {t('camino.fog')}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  text: { position: 'absolute', top: 140, left: space.s6, right: space.s6, textAlign: 'center' },
});
