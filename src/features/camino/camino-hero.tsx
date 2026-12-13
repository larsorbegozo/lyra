import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArtBackdrop } from '@/ui/art-backdrop';
import { homeArt } from '@/ui/home-art';
import { MascotSlot } from '@/ui/mascot-slot';
import { nightScene, size, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** The pack's layout grid (assets/home/layout/screen.json): the hero is its top 196dp of 428. */
const GRID_WIDTH = 428;
const HERO_HEIGHT = 196;
/** The scenery behind the text, back to front, at its place on the grid. */
const SCENERY = [
  { art: homeArt.mountains, x: 0, y: 0 },
  { art: homeArt.constellationLight, x: 328, y: 67 },
  { art: homeArt.constellation, x: 328, y: 67 },
  { art: homeArt.grass, x: 4, y: 166 },
  { art: homeArt.lanternLight, x: 83, y: 124 },
  { art: homeArt.embers, x: 97, y: 132 },
  { art: homeArt.lantern, x: 103, y: 139 },
  { art: homeArt.rays, x: 97, y: 71 },
];
const BUBBLE = { x: 133, y: 72 };
/** Where Lyra stands: her middle and her feet on the grid. */
const LYRA = { center: 65, feet: 183 };

/** The hero's height under the status bar and at the normal text size. */
export function useHeroHeight(): number {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return insets.top + (HERO_HEIGHT * width) / GRID_WIDTH;
}

/**
 * The top of Inicio: mountains, the lantern on its ledge and Lyra with a speech bubble, scaled from the grid to the
 * screen's width. The art hangs from the bottom, so a bubble that large text makes taller grows into more sky.
 */
export function CaminoHero() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = width / GRID_WIDTH;
  const { speech, sparkles } = homeArt;

  return (
    <View style={{ paddingTop: insets.top, backgroundColor: nightScene.heroSky }}>
      <View style={[styles.hero, { minHeight: HERO_HEIGHT * scale }]}>
        <View style={[styles.scenery, { height: HERO_HEIGHT * scale }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {SCENERY.map(({ art, x, y }) => (
            <Image
              key={`${art.source}-${x}-${y}`}
              source={art.source}
              style={{ position: 'absolute', left: x * scale, top: y * scale, width: art.width * scale, height: art.height * scale }}
            />
          ))}
          <View style={[styles.lyra, { left: LYRA.center * scale - size.mascotHero / 2, top: LYRA.feet * scale - size.mascotHero }]}>
            <MascotSlot size="hero" />
          </View>
        </View>
        <ArtBackdrop
          source={speech.source}
          style={{
            marginLeft: BUBBLE.x * scale,
            marginBottom: (HERO_HEIGHT - BUBBLE.y - speech.height) * scale,
            width: speech.width * scale,
            minHeight: speech.height * scale,
          }}
          contentStyle={[styles.bubble, { paddingLeft: space.s6 * scale }]}
        >
          <ThemedText variant="speech" style={styles.line}>
            {t('camino.hero')}
          </ThemedText>
          <Image
            source={sparkles.source}
            style={[styles.sparkles, { width: sparkles.width * scale, height: sparkles.height * scale }]}
          />
        </ArtBackdrop>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { justifyContent: 'flex-end' },
  scenery: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  lyra: { position: 'absolute' },
  bubble: { justifyContent: 'center', paddingRight: space.s2, paddingVertical: space.s1 },
  line: { color: nightScene.bubbleText },
  sparkles: { position: 'absolute', right: space.s3, bottom: space.s3 },
});
