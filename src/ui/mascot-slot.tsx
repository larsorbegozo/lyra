import { useEffect } from 'react';
import { Canvas, Group, RadialGradient, Rect, Skia, Skottie, vec } from '@shopify/react-native-skia';
import type { SkSkottieAnimation } from '@shopify/react-native-skia';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { fadeStops } from './mascot-fade';
import { mascotArtwork } from './mascot-poses';
import type { MascotFraming, MascotPose } from './mascot-poses';
import { StarMark, starColorsOf } from './star-mark';
import { useTheme } from './theme';
import { useFrameWatchdog } from './use-frame-watchdog';

/** The width of a Dominada word's star as `StarMark` draws it, in its own dp (design/DESIGN.md §9). */
const STAR_WIDTH = 20;

/**
 * The head is drawn at the slot's full size and pushed down by this share of it: her neck then leaves through the bottom,
 * where the fade is already transparent, instead of ending in a flat cut inside the glow.
 */
const AVATAR_DROP = 0.1;
/** The violet is solid up to this share of the radius and then dissolves, along a smooth curve, into the night. */
const AVATAR_SOLID = 0.42;
const AVATAR_FADE = fadeStops(16, AVATAR_SOLID);

/** Parsing the art costs a few milliseconds, so each file is parsed once, the first time a slot needs it. */
const animations = new Map<MascotFraming, SkSkottieAnimation | null>();
function animationOf(framing: MascotFraming) {
  if (!animations.has(framing)) {
    animations.set(framing, Skia.Skottie.Make(mascotArtwork(framing).json));
  }
  return animations.get(framing) ?? null;
}

interface MascotSlotProps {
  size: 'sm' | 'md' | 'lg' | 'home';
  /** Which of Lyra's moods plays. */
  pose?: MascotPose;
  /**
   * Her head only, on a violet glow (`primary`, the app icon's color) that dissolves into the night band: the art is dark like
   * the sky it sits on, so the violet gives it contrast, and the fade keeps the edge from showing. For Home, where the whole dog came out too small (asked by Lars,
   * 6 December 2026).
   */
  avatar?: boolean;
}

/**
 * The mascot's fixed-size frame (design/DESIGN.md §10, §11): Lyra playing one of her poses on a loop. The smallest size
 * (48dp) shows only her head. She is a Lottie file played by Skia on the UI thread; it stops if frames average over
 * 22 ms (§6), and with reduce motion she holds the middle of the pose. If the art cannot be read, the slot falls back to
 * a Dominada word's star, as before her art existed. Decoration, so a screen reader skips it.
 */
export function MascotSlot({ size: slot, pose = 'idle', avatar = false }: MascotSlotProps) {
  const { colors, size } = useTheme();
  const side = { sm: size.mascotSm, md: size.mascotMd, lg: size.mascotLg, home: size.mascotHome }[slot];
  const framing: MascotFraming = slot === 'sm' || avatar ? 'head' : 'body';
  const animation = animationOf(framing);
  const art = mascotArtwork(framing);
  const { from, to } = art.segments[pose];

  const reduceMotion = useReducedMotion();
  const stopped = useFrameWatchdog(!reduceMotion && animation !== null);
  const clock = useSharedValue(from);
  const held = Math.round((from + to) / 2);
  const frame = useDerivedValue(() => (reduceMotion || stopped.value ? held : clock.value));

  useEffect(() => {
    if (reduceMotion || animation === null) return;
    clock.set(from);
    // The last frame of a segment is the first of the next pose, so a loop ends one frame short of it.
    clock.set(
      withRepeat(withTiming(to - 1, { duration: ((to - 1 - from) / art.fps) * 1000, easing: Easing.linear }), -1),
    );
    return () => cancelAnimation(clock);
  }, [reduceMotion, animation, clock, from, to, art.fps]);

  return (
    <Canvas
      style={{ width: side, height: side }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {animation === null ? (
        <Group transform={[{ scale: side / STAR_WIDTH }]}>
          <StarMark
            x={STAR_WIDTH / 2}
            y={STAR_WIDTH / 2}
            look={{ state: 'mastered', due: false }}
            colors={starColorsOf(colors)}
            flat
          />
        </Group>
      ) : (
        <Group layer={avatar}>
          {avatar && <Rect x={0} y={0} width={side} height={side} color={colors.primary} />}
          <Group
            transform={
              avatar
                ? [{ translateY: side * AVATAR_DROP }, { scale: side / art.side }]
                : [{ scale: side / art.side }]
            }
          >
            <Skottie animation={animation} frame={frame} />
          </Group>
          {avatar && (
            <Rect x={0} y={0} width={side} height={side} blendMode="dstIn">
              <RadialGradient c={vec(side / 2, side / 2)} r={side / 2} colors={AVATAR_FADE.colors} positions={AVATAR_FADE.positions} />
            </Rect>
          )}
        </Group>
      )}
    </Canvas>
  );
}
