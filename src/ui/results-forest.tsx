import { StyleSheet, useWindowDimensions } from 'react-native';

import { MotionSprite } from './motion-sprite';

const FOREST = {
  moving: require('../../assets/motion/forest.webp'),
  still: require('../../assets/motion/still/forest.png'),
};
// The art's pixels, for its shape on any width.
const RATIO = 624 / 1170;

/** The forest swaying along the bottom of the screens after a session (design/DESIGN.md §14, Session results). */
export function ResultsForest() {
  const { width } = useWindowDimensions();
  return <MotionSprite {...FOREST} width={width} height={width * RATIO} style={styles.forest} />;
}

const styles = StyleSheet.create({
  forest: { position: 'absolute', bottom: 0 },
});
