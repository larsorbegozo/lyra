import { Image, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig, ReduceMotion } from 'react-native-reanimated';

import forest from '../../../assets/video/forest.mp4';
import forestStill from '../../../assets/video/forest.png';
import summit from '../../../assets/video/summit.mp4';
import summitStill from '../../../assets/video/summit.png';
import valley from '../../../assets/video/valley.mp4';
import valleyStill from '../../../assets/video/valley.png';
import { AmbientVideo } from '@/ui/ambient-video';
import { homeArt } from '@/ui/home-art';
import { duration, nightScene } from '@/ui/theme';

/** One scene per zone of the path, the lowest first, each with the color of its top row and the name the panel gives it. */
export const ZONE_SCENES = [
  { name: 'camino.zoneValley', video: valley, still: valleyStill, sky: nightScene.panelSky },
  { name: 'camino.zoneForest', video: forest, still: forestStill, sky: nightScene.zoneSky },
  { name: 'camino.zoneSummit', video: summit, still: summitStill, sky: nightScene.zoneSky },
] as const;

export const sceneOf = (zone: number) => ZONE_SCENES[zone] ?? ZONE_SCENES[0];

// The new scene fades in over the old one, which stays solid until covered. A fade is not motion, so it stays with reduce motion.
const enter = FadeIn.duration(duration.slow).reduceMotion(ReduceMotion.Never);
const leave = FadeOut.delay(duration.slow).duration(1).reduceMotion(ReduceMotion.Never);

/** The scene behind the path: it stays put, and changes with the zone in view. */
export function CaminoScene({ zone, width }: { zone: number; width: number }) {
  const scene = sceneOf(zone);
  // The video and the stars over it share the map's shape.
  const size = { width, height: (width * homeArt.mapStars.height) / homeArt.mapStars.width };
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LayoutAnimationConfig skipEntering>
        <Animated.View key={scene.name} entering={enter} exiting={leave} style={[StyleSheet.absoluteFill, { backgroundColor: scene.sky }]}>
          <AmbientVideo source={scene.video} poster={scene.still} style={[styles.scenery, size]} />
          <Image source={homeArt.mapStars.source} style={[styles.scenery, size]} />
        </Animated.View>
      </LayoutAnimationConfig>
    </View>
  );
}

const styles = StyleSheet.create({
  scenery: { position: 'absolute', left: 0, bottom: 0 },
});
