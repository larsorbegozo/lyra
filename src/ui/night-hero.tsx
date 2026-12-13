import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import inicio from '../../assets/video/inicio.mp4';
import inicioStill from '../../assets/video/inicio.png';
import misiones from '../../assets/video/misiones.mp4';
import misionesStill from '../../assets/video/misiones.png';
import palabras from '../../assets/video/palabras.mp4';
import palabrasStill from '../../assets/video/palabras.png';
import { AmbientVideo } from '@/ui/ambient-video';
import { ArtBackdrop } from '@/ui/art-backdrop';
import { GRID_WIDTH, homeArt } from '@/ui/home-art';
import type { Art } from '@/ui/home-art';
import { MascotSlot } from '@/ui/mascot-slot';
import type { MascotPose } from '@/ui/mascot-poses';
import { invisible, nightScene, size, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** The hero is the top of the packs' layout grid (assets/home/layout/screen.json). */
const HERO_HEIGHT = 196;
/** How much of the hero's foot, on the grid, dissolves into the ground under it: the pines and the mountains' base. */
const FADE_HEIGHT = 56;
/** The sky behind a hero, one scene per tab, with its height on the grid. */
const SCENES = {
  inicio: { source: inicio, poster: inicioStill, height: HERO_HEIGHT },
  palabras: { source: palabras, poster: palabrasStill, height: 184 },
  misiones: { source: misiones, poster: misionesStill, height: 189 },
};

/** A piece of art at its top left corner on the grid. */
export interface Piece {
  art: Art;
  x: number;
  y: number;
}

/** The hero's height under the status bar and at the normal text size. */
export function useHeroHeight(): number {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return insets.top + (HERO_HEIGHT * width) / GRID_WIDTH;
}

interface NightHeroProps {
  scene: keyof typeof SCENES;
  pose: MascotPose;
  /** What Lyra says, in her voice (design/DESIGN.md §8). */
  line: string;
  /** Where she stands: the middle of her art and its ground on the grid. */
  lyra: { center: number; feet: number };
  bubble: Piece;
  /** The flat colour under the hero, when the page has one: the scenery fades into it behind Lyra. */
  ground?: string;
}

/**
 * The top of a night tab: an animated sky over mountains and Lyra with a speech bubble, scaled from the grid to the screen's width. The art hangs
 * from the bottom, so a bubble that large text makes taller grows into more sky.
 */
export function NightHero({ scene, pose, line, lyra, bubble, ground }: NightHeroProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = width / GRID_WIDTH;
  const { sparkles } = homeArt;
  const sky = SCENES[scene];

  return (
    <View style={{ paddingTop: insets.top, backgroundColor: nightScene.heroSky }}>
      <View style={[styles.hero, { minHeight: HERO_HEIGHT * scale }]}>
        <View
          style={[styles.scenery, { height: HERO_HEIGHT * scale }]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <AmbientVideo source={sky.source} poster={sky.poster} style={[styles.sky, { height: sky.height * scale }]} />
          {ground !== undefined && (
            <View
              style={[
                styles.fade,
                { height: FADE_HEIGHT * scale, backgroundImage: `linear-gradient(to bottom, ${invisible(ground)} 0%, ${ground} 100%)` },
              ]}
            />
          )}
          <View style={[styles.lyra, { left: lyra.center * scale - size.mascotHero / 2, top: lyra.feet * scale - size.mascotHero }]}>
            <MascotSlot size="hero" pose={pose} />
          </View>
        </View>
        <ArtBackdrop
          source={bubble.art.source}
          style={{
            marginLeft: bubble.x * scale,
            marginBottom: (HERO_HEIGHT - bubble.y - bubble.art.height) * scale,
            width: bubble.art.width * scale,
            minHeight: bubble.art.height * scale,
          }}
          contentStyle={[styles.bubble, { paddingLeft: space.s6 * scale }]}
        >
          <ThemedText variant="speech" style={styles.line}>
            {line}
          </ThemedText>
          <Image source={sparkles.source} style={[styles.sparkles, { width: sparkles.width * scale, height: sparkles.height * scale }]} />
        </ArtBackdrop>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { justifyContent: 'flex-end' },
  scenery: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  sky: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  lyra: { position: 'absolute' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bubble: { justifyContent: 'center', paddingRight: space.s2, paddingVertical: space.s1 },
  line: { color: nightScene.bubbleText },
  sparkles: { position: 'absolute', right: space.s1, bottom: space.s1 },
});
