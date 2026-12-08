import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';

import { scatterStars } from '@/core/constellation';
import { MascotSlot } from '@/ui/mascot-slot';
import { screenGutter, space, stackedFontScale, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

const STARS = 26;
const STAR_RADII = [0.6, 1, 1.4] as const;
const STAR_OPACITIES = [0.2, 0.3, 0.45] as const;

/** The band's shape: a night rectangle whose bottom edge dips in a shallow curve, lowest in the middle. */
const bandPath = (width: number, height: number, curve: number) =>
  `M0 0 H${width} V${height - curve} Q${width / 2} ${height + curve} 0 ${height - curve} Z`;

/**
 * The top of Palabras (design/DESIGN.md §14, Learn): a night band with Lyra and how many words the learner has learned.
 * Its stars are still and seeded, so they never move between visits. A screen reader hears it as one sentence.
 */
export function PalabrasBand({ learned }: { learned: number }) {
  const { t, i18n } = useTranslation();
  const { colors, size } = useTheme();
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  const [box, setBox] = useState({ width: 0, height: 0 });
  const stars = useMemo(
    () =>
      scatterStars(STARS, 'palabras-band').map((point, index) => ({
        ...point,
        r: STAR_RADII[index % STAR_RADII.length],
        opacity: STAR_OPACITIES[index % STAR_OPACITIES.length],
      })),
    [],
  );
  const number = new Intl.NumberFormat(i18n.language).format(learned);

  return (
    <View
      accessible
      accessibilityLabel={t('words.band.label', { count: learned, number })}
      onLayout={(event: LayoutChangeEvent) => setBox(event.nativeEvent.layout)}
      style={[styles.band, stacked && styles.stacked, { paddingBottom: space.s4 + size.bandCurve }]}
    >
      <Canvas
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Path path={bandPath(box.width, box.height, size.bandCurve)} color={colors.sky} />
        <Group clip={bandPath(box.width, box.height, size.bandCurve)}>
          {stars.map((star, index) => (
            <Circle
              key={index}
              cx={star.x * box.width}
              cy={star.y * box.height}
              r={star.r}
              color={colors.starlight}
              opacity={star.opacity}
            />
          ))}
        </Group>
      </Canvas>
      <MascotSlot size="md" avatar pose={learned > 0 ? 'happy' : 'curious'} />
      <View style={!stacked && styles.words}>
        <ThemedText variant="bodyStrong" color="starlight">
          {t('words.band.lead')}
        </ThemedText>
        <View style={styles.count}>
          <ThemedText variant="display" color="starlight">
            {number}
          </ThemedText>
          <ThemedText variant="bodyStrong" color="starlight">
            {t('words.band.unit', { count: learned })}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s4,
    paddingHorizontal: screenGutter,
    paddingTop: space.s3,
  },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
  words: { flex: 1 },
  count: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: space.s2 },
});
