import { Image } from 'expo-image';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MotionSprite } from './motion-sprite';
import { space } from './theme';

const MOUNTAINS = require('../../assets/motion/still/mountains.png');
const MOON = {
  moving: require('../../assets/motion/moon.webp'),
  still: require('../../assets/motion/still/moon.png'),
};
const FOREST = {
  moving: require('../../assets/motion/forest.webp'),
  still: require('../../assets/motion/still/forest.png'),
};
// The art's pixels, for its shape on any width.
const MOUNTAINS_RATIO = 588 / 1284;
const FOREST_RATIO = 288 / 1170;
const MOON_SIZE = { width: 70, height: 54 };

/**
 * The scene behind the screens after a session: still mountains along the bottom, a forest swaying over them and the
 * moon (design/DESIGN.md §14, Session results). The mountains hold still: their loop is the heaviest.
 */
export function ResultsScenery() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <>
      <Image source={MOUNTAINS} style={[styles.bottom, { width, height: width * MOUNTAINS_RATIO }]} />
      <MotionSprite {...FOREST} width={width} height={width * FOREST_RATIO} style={styles.bottom} />
      <MotionSprite {...MOON} {...MOON_SIZE} style={[styles.moon, { top: insets.top + space.s2 }]} />
    </>
  );
}

const styles = StyleSheet.create({
  bottom: { position: 'absolute', bottom: 0 },
  moon: { position: 'absolute', right: space.s4 },
});
