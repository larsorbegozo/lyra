import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import raceStill from '../../assets/session-intro/contrarreloj.jpg';
import race from '../../assets/session-intro/contrarreloj.mp4';
import sceneStill from '../../assets/games/scene.png';
import scene from '../../assets/video/games.mp4';
import { AmbientVideo } from './ambient-video';
import { ResultsForest } from './results-forest';
import { StarField } from './star-field';
import { duration, nightScene, raceDim, raceSeam, raceShade, resultsSky, space, ThemeProvider, useTheme } from './theme';

interface NightScreenProps {
  /** Seeds the star field, so each night screen has its own sky that never moves between visits. */
  seed: string;
  /**
   * The sky fades in over what was behind it, for a screen that turns to night where it stands (the study screen when
   * its results appear). An opacity fade, which reduce motion keeps (design/DESIGN.md §6).
   */
  fadeIn?: boolean;
  /**
   * A look of its own instead of the star field (§14): `game` is the games' look over Lars's pixel scene; `results`, the
   * screens after a session, a violet sky with the forest at the bottom; `race`, Contrarreloj's racetrack in the games' look.
   */
  look?: 'game' | 'results' | 'race';
  /** The racetrack steps back while a run is being played, fading there and back. */
  dim?: boolean;
  children: ReactNode;
}

/** The looks that stand on a looping scene: its art, its height for its width, and the sky above it on a taller screen. */
const SCENES = {
  game: { source: scene, poster: sceneStill, ratio: 844 / 390, sky: null },
  race: { source: race, poster: raceStill, ratio: 16 / 9, sky: nightScene.contrarrelojSky },
};

const skyFade = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

/**
 * A night screen (design/DESIGN.md §2, Night screens): the whole screen is the night sky, in light mode too. Everything
 * inside renders with the dark palette, over a still star field, with light status bar content while the screen is the
 * one in view. Children bring no background of their own.
 */
export function NightScreen({ seed, fadeIn = false, look, dim = false, children }: NightScreenProps) {
  return (
    <ThemeProvider scheme={look === 'race' ? 'game' : (look ?? 'dark')}>
      <Sky seed={seed} fadeIn={fadeIn} look={look} dim={dim}>
        {children}
      </Sky>
    </ThemeProvider>
  );
}

interface SkyProps {
  seed: string;
  fadeIn: boolean;
  look: NightScreenProps['look'];
  dim: boolean;
  children: ReactNode;
}

function Sky({ seed, fadeIn, look, dim, children }: SkyProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const backdrop = look === 'game' || look === 'race' ? SCENES[look] : null;
  const results = look === 'results';
  // A screen covered by another stays mounted, so the light status bar is only asked for while this one is in view.
  const focused = useIsFocused();
  return (
    <View style={styles.screen}>
      {focused && <StatusBar style="light" />}
      <Animated.View entering={fadeIn ? skyFade : undefined} style={[styles.sky, { backgroundColor: results ? resultsSky.top : (backdrop?.sky ?? colors.sky) }, results && styles.dusk]}>
        {backdrop !== null ? (
          <>
            {/* As wide as the screen and standing on its bottom edge. */}
            <AmbientVideo source={backdrop.source} poster={backdrop.poster} style={[styles.scene, look === 'game' && styles.dimmed, { width, height: width * backdrop.ratio }]} />
            {look === 'race' && (
              <>
                {/* The scene's top edge fades into the sky above it, also while the scene is still loading in. */}
                <View style={[styles.seam, { bottom: width * backdrop.ratio - space.s6, experimental_backgroundImage: raceSeam }]} />
                <View style={styles.shade} />
                <Animated.View
                  style={[styles.sky, { backgroundColor: raceDim, opacity: dim ? 1 : 0, transitionProperty: 'opacity', transitionDuration: duration.slow }]}
                />
              </>
            )}
          </>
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
  dusk: { experimental_backgroundImage: resultsSky.gradient },
  screen: { flex: 1 },
  sky: StyleSheet.absoluteFill,
  shade: { ...StyleSheet.absoluteFill, experimental_backgroundImage: raceShade },
  scene: { position: 'absolute', bottom: 0 },
  seam: { position: 'absolute', left: 0, right: 0, height: space.s6 },
  // Dimmed into the night behind it, so what the game asks stands clear of its clouds, stars and hills.
  dimmed: { opacity: 0.45 },
});
