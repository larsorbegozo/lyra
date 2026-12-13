import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import sceneStill from '../../assets/games/scene.png';
import scene from '../../assets/video/games.mp4';
import { AmbientVideo } from './ambient-video';
import { ResultsForest } from './results-forest';
import { StarField } from './star-field';
import { duration, resultsSky, ThemeProvider, useTheme } from './theme';

interface NightScreenProps {
  /** Seeds the star field, so each night screen has its own sky that never moves between visits. */
  seed: string;
  /**
   * The sky fades in over what was behind it, for a screen that turns to night where it stands (the study screen when
   * its results appear). An opacity fade, which reduce motion keeps (design/DESIGN.md §6).
   */
  fadeIn?: boolean;
  /** A game's screen: the games' look, over Lars's pixel scene instead of the star field (§14). */
  game?: boolean;
  /** A screen after a session: their look, over a violet sky with the forest at the bottom (§14). */
  results?: boolean;
  children: ReactNode;
}

const SCENE = { width: 390, height: 844 };

const skyFade = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

/**
 * A night screen (design/DESIGN.md §2, Night screens): the whole screen is the night sky, in light mode too. Everything
 * inside renders with the dark palette, over a still star field, with light status bar content while the screen is the
 * one in view. Children bring no background of their own.
 */
export function NightScreen({ seed, fadeIn = false, game = false, results = false, children }: NightScreenProps) {
  return (
    <ThemeProvider scheme={results ? 'results' : game ? 'game' : 'dark'}>
      <Sky seed={seed} fadeIn={fadeIn} game={game} results={results}>
        {children}
      </Sky>
    </ThemeProvider>
  );
}

interface SkyProps {
  seed: string;
  fadeIn: boolean;
  game: boolean;
  results: boolean;
  children: ReactNode;
}

function Sky({ seed, fadeIn, game, results, children }: SkyProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  // A screen covered by another stays mounted, so the light status bar is only asked for while this one is in view.
  const focused = useIsFocused();
  return (
    <View style={styles.screen}>
      {focused && <StatusBar style="light" />}
      <Animated.View entering={fadeIn ? skyFade : undefined} style={[styles.sky, { backgroundColor: results ? resultsSky[0] : colors.sky }, results && styles.dusk]}>
        {game ? (
          // As wide as the screen and standing on its bottom edge; a taller screen has more plain sky above it.
          <AmbientVideo source={scene} poster={sceneStill} style={[styles.scene, { width, height: (width * SCENE.height) / SCENE.width }]} />
        ) : results ? (
          <ResultsForest />
        ) : (
          <StarField seed={seed} />
        )}
      </Animated.View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  dusk: { experimental_backgroundImage: `linear-gradient(to bottom, ${resultsSky[0]} 45%, ${resultsSky[1]})` },
  screen: { flex: 1 },
  sky: StyleSheet.absoluteFill,
  // Dimmed into the night behind it, so what the game asks stands clear of its clouds, stars and hills.
  scene: { position: 'absolute', bottom: 0, opacity: 0.45 },
});
