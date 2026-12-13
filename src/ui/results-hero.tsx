import { StyleSheet, useWindowDimensions, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { MotionSprite } from './motion-sprite';
import type { MotionArt } from './motion-sprite';
import { resultsSky, screenGutter, space, useTheme } from './theme';
import { ThemedText } from './themed-text';

const MOUNTAINS = {
  moving: require('../../assets/motion/mountains.webp'),
  still: require('../../assets/motion/still/mountains.png'),
};
const MOON = {
  moving: require('../../assets/motion/moon.webp'),
  still: require('../../assets/motion/still/moon.png'),
};
const MOUNTAINS_RATIO = 588 / 1284;
const MOON_SIZE = { width: 62, height: 48 };
/** Lyra's box. Her art leaves the top of it empty, so the scene is lower than the box and her grass sits on its floor. */
const LYRA_SIZE = 256;
const SCENE_HEIGHT = 224;
const LYRA_BOTTOM = -18;
/** Where the stars sit, as shares of the scene. */
const STARS = [
  { left: '19%', top: '8%' },
  { left: '82%', top: '34%' },
  { left: '77%', top: '48%' },
] as const;

/** A four-pointed pixel star, as the ones around a title. */
function Sparkle({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const bar = { backgroundColor: colors.starText };
  return (
    <View style={[styles.sparkle, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.upright, bar]} />
      <View style={[styles.flat, bar]} />
    </View>
  );
}

/**
 * The top of a screen after a session (design/DESIGN.md §14, Session results): its title between two stars, then Lyra
 * before the mountains, under the moon.
 */
export function ResultsHero({ title, art }: { title: string; art: MotionArt }) {
  const { width } = useWindowDimensions();
  return (
    <View style={styles.hero}>
      <View style={styles.title}>
        <Sparkle />
        <ThemedText variant="title" accessibilityRole="header" style={styles.words}>
          {title}
        </ThemedText>
        <Sparkle />
      </View>
      <View style={[styles.scene, { width }]}>
        <MotionSprite {...MOUNTAINS} width={width} height={width * MOUNTAINS_RATIO} style={styles.mountains} />
        <View style={styles.foot} />
        <MotionSprite {...MOON} {...MOON_SIZE} style={styles.moon} />
        {STARS.map((at) => (
          <Sparkle key={at.left} style={[styles.star, at]} />
        ))}
        <MotionSprite {...art} width={LYRA_SIZE} style={styles.lyra} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Out to the screen's edges from inside its padded content.
  hero: { alignItems: 'center', gap: space.s4, marginHorizontal: -screenGutter },
  title: { flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: screenGutter },
  words: { flexShrink: 1, textAlign: 'center' },
  scene: { height: SCENE_HEIGHT, alignItems: 'center' },
  mountains: { position: 'absolute', bottom: 0 },
  // The art ends in a hard, bluer edge: its base fades into the sky under it.
  foot: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: space.s9,
    experimental_backgroundImage: `linear-gradient(to bottom, ${resultsSky.footClear}, ${resultsSky.foot})`,
  },
  moon: { position: 'absolute', left: space.s4, top: space.s9 },
  lyra: { position: 'absolute', bottom: LYRA_BOTTOM },
  sparkle: { width: space.s3, height: space.s3, alignItems: 'center', justifyContent: 'center' },
  upright: { position: 'absolute', width: 3, height: space.s3 },
  flat: { position: 'absolute', width: space.s3, height: 3 },
  star: { position: 'absolute' },
});
