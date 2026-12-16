import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { AmbientVideo } from '@/ui/ambient-video';
import { GroupIcon } from '@/ui/group-icon';
import { MotionSprite } from '@/ui/motion-sprite';
import { NightScreen } from '@/ui/night-screen';
import { duration, invisible, space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { sessionScene } from './session-scenes';
import type { SessionScene } from './session-scenes';

/** What the screen that starts a session says it is about to study. */
export interface SessionIntroInfo {
  icon: string;
  /** The pack's id of the part's group, which picks its scene; a review has none. */
  group?: string;
  /** The group's name, or "Repaso" for a review of the path. */
  name: string;
  /** The part's number inside its group; a review has none. */
  number?: string;
  /** A line under the name instead of the part's number (Contrarreloj's mode). */
  subtitle?: string;
  /**
   * The screen behind already plays this scene, so the intro draws only its icon and name over it. Two players of one
   * video, one fading out over the other, paint black on Android.
   */
  overScene?: boolean;
}

const fade = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

/**
 * The icon and name shown for a moment before a session of the path (design/DESIGN.md §14, Session intro); a tap goes on
 * at once. A group with a scene shows it, the rest the night sky.
 */
export function SessionIntro({ icon, group, name, number, subtitle, overScene = false, onDone }: SessionIntroInfo & { onDone: () => void }) {
  const { t } = useTranslation();
  const part = subtitle ?? (number === undefined ? null : t('group.partShort', { part: number }));
  const scene = sessionScene(group);
  const label = part === null ? name : `${name}, ${part}`;
  const title = (
    <>
      <ThemedText variant="title" style={styles.text}>
        {name}
      </ThemedText>
      {part === null ? null : (
        <ThemedText variant="body" color="textMuted">
          {part}
        </ThemedText>
      )}
    </>
  );
  if (scene !== null) {
    return (
      <Scene scene={scene} overScene={overScene} label={label} onDone={onDone}>
        {title}
      </Scene>
    );
  }
  return (
    <NightScreen seed={name}>
      <Pressable onPress={onDone} style={styles.screen} accessibilityRole="button" accessibilityLabel={label}>
        <Animated.View entering={fade} style={styles.block}>
          <Icon icon={icon} review={number === undefined} />
          {title}
        </Animated.View>
      </Pressable>
    </NightScreen>
  );
}

interface SceneProps {
  scene: SessionScene;
  overScene: boolean;
  label: string;
  onDone: () => void;
  children: ReactNode;
}

/** The scene is 9:16 and stands on the screen's bottom edge, as wide as the screen; a taller screen has more sky above. */
function Scene({ scene, overScene, label, onDone, children }: SceneProps) {
  const { width, height } = useWindowDimensions();
  const iconSize = scene.iconSize(width);
  const sceneHeight = (width * 16) / 9;
  const top = height - sceneHeight;
  return (
    <ThemeProvider scheme="game">
      <StatusBar style="light" />
      <Pressable onPress={onDone} style={[styles.scene, !overScene && { backgroundColor: scene.sky }]} accessibilityRole="button" accessibilityLabel={label}>
        {!overScene && (
          <>
            <AmbientVideo source={scene.video} poster={scene.poster} style={[styles.video, { width, height: sceneHeight }]} />
            {/* The video's top row is not quite the sky's colour on every phone, so its edge fades into the sky. */}
            <View style={[styles.seam, { top, backgroundImage: `linear-gradient(to bottom, ${scene.sky}, ${invisible(scene.sky)})` }]} />
          </>
        )}
        <MotionSprite
          {...scene.icon}
          width={iconSize}
          style={[styles.icon, { top: top + sceneHeight * ICON_CENTER - iconSize / 2, left: (width - iconSize) / 2 }]}
        />
        <Animated.View entering={fade} style={[styles.sceneText, { top: top + sceneHeight * TEXT_TOP }]}>
          {children}
        </Animated.View>
      </Pressable>
    </ThemeProvider>
  );
}

// Its own component, so it reads the night screen's colors.
function Icon({ icon, review }: { icon: string; review: boolean }) {
  const { colors } = useTheme();
  return <GroupIcon name={icon} color={colors.starlight} size={ICON} drawn={review} />;
}

/** Twice the art's size, so its pixels stay square. */
const ICON = 96;
/** Where the scene's icon (its middle) and the name sit on the scene, from the art's 360 × 640 layout. */
const ICON_CENTER = 0.39;
const TEXT_TOP = 0.53;

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.s6 },
  block: { alignItems: 'center', gap: space.s3 },
  text: { textAlign: 'center' },
  scene: { flex: 1 },
  video: { position: 'absolute', bottom: 0, left: 0 },
  seam: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: space.s6,
  },
  icon: { position: 'absolute' },
  sceneText: { position: 'absolute', left: space.s6, right: space.s6, alignItems: 'center', gap: space.s1 },
});
