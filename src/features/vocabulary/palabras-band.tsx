import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MascotSlot } from '@/ui/mascot-slot';
import { fieldStars } from '@/ui/star-field';
import { screenGutter, space, stackedFontScale, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { bandProgress } from './palabras';

const STARS = 26;
/** One bar per tenth of the way. */
const SEGMENTS = 10;
/** A tenth not yet reached, faint against the night. */
const EMPTY_OPACITY = 0.4;

/** The band's shape: a night rectangle whose bottom edge dips in a shallow curve, lowest in the middle. */
const bandPath = (width: number, height: number, curve: number) =>
  `M0 0 H${width} V${height - curve} Q${width / 2} ${height + curve} 0 ${height - curve} Z`;

/**
 * The top of Palabras (design/DESIGN.md §14, Learn): a night band with Lyra and the share of the words the learner has
 * learned, as a percentage, ten bars and the two counts.
 * Its stars are `StarField`'s, still and seeded, so they never move between visits. A screen reader hears it as one sentence.
 */
export function PalabrasBand({ learned, total }: { learned: number; total: number }) {
  const { t, i18n } = useTranslation();
  const { colors, radius, size } = useTheme();
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  const [box, setBox] = useState({ width: 0, height: 0 });
  // StarField's stars, drawn here so the band's curve can clip them.
  const stars = useMemo(() => fieldStars('palabras-band', STARS), []);
  const number = new Intl.NumberFormat(i18n.language);
  const { share, underOne, segments } = bandProgress(learned, total);
  const percentage = new Intl.NumberFormat(i18n.language, { style: 'percent' });
  const percent = underOne ? `<${percentage.format(0.01)}` : percentage.format(share);
  const counts = t('words.band.counts', { count: total, learned: number.format(learned), total: number.format(total) });

  return (
    <View
      accessible
      accessibilityLabel={t('words.band.label', { percent, counts })}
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
      <View style={{ margin: -size.mascotBandOverlap }}>
        <MascotSlot size="band" avatar pose={learned > 0 ? 'happy' : 'curious'} />
      </View>
      <View style={stacked ? styles.centered : styles.words}>
        <ThemedText variant="bodyStrong" color="starlight">
          {t('words.band.lead')}
        </ThemedText>
        <View style={styles.progress}>
          <ThemedText variant="display" color="starlight">
            {percent}
          </ThemedText>
          <View style={styles.bars}>
            {Array.from({ length: SEGMENTS }, (_, index) => (
              <View
                key={index}
                style={{
                  width: size.bandBarWidth,
                  height: size.bandBarHeight,
                  borderRadius: radius.pill,
                  backgroundColor: index < segments ? colors.star : colors.starNew,
                  opacity: index < segments ? 1 : EMPTY_OPACITY,
                }}
              />
            ))}
          </View>
        </View>
        <ThemedText variant="label" color="starlight">
          {counts}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s2,
    paddingHorizontal: screenGutter,
    paddingTop: space.s3,
  },
  stacked: { flexDirection: 'column' },
  words: { flexShrink: 1 },
  centered: { alignItems: 'center' },
  progress: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: space.s2 },
  bars: { flexDirection: 'row', gap: space.s1 },
});
