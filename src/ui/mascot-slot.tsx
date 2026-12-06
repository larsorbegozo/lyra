import { useEffect, useMemo } from 'react';
import {
  Blur,
  Canvas,
  ColorMatrix,
  Group,
  LinearGradient,
  Paint,
  RadialGradient,
  Rect,
  Skia,
  Skottie,
  vec,
} from '@shopify/react-native-skia';
import type { SkSkottieAnimation } from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { alphaStops, fadeStops, rgbOf } from './mascot-fade';
import { mascotArtwork } from './mascot-poses';
import type { MascotFraming, MascotPose } from './mascot-poses';
import { StarMark, starColorsOf } from './star-mark';
import { useTheme } from './theme';
import { useFrameWatchdog } from './use-frame-watchdog';

/** The width of a Dominada word's star as `StarMark` draws it, in its own dp (design/DESIGN.md §9). */
const STAR_WIDTH = 20;

/**
 * The head is drawn at this share of the slot, so her ears, the question mark and the lines of her notice stay inside
 * the part of the glow that is still solid (Lars's reference, 6 December 2026: the first version filled the slot and cut
 * them off).
 */
const AVATAR_ART = 0.72;
/** Pushed down (up, when negative) by this share of the slot; her neck then fades out before the bottom edge. */
const AVATAR_DROP = -0.02;
/**
 * `Lyra_Avatar.json` has its camera pushed 34 of its 512 units to the right, because when her head tilts in `curious` her
 * question mark reaches past the composition's left edge, and Skottie cuts off everything outside the composition. The
 * slot pulls the art back by the same share so her head stays in the middle of the glow.
 */
const AVATAR_CAMERA_SHIFT = 34 / 512;
/** The glow behind her: this strong at the middle, dissolving along a smooth curve into the night by the slot's edge. */
const GLOW_PEAK = 0.6;
const GLOW_SOLID = 0;
/**
 * Where the glow is centered, as a share of the slot's height: on her head, which sits above the middle. Its radius is the
 * same share, so it has faded to nothing by the time it reaches the top edge and is never cut there.
 */
const GLOW_CENTER_Y = 0.5;
/**
 * Sketch 5, "rim light + ambient glow + underlighting" (Lars, 6 December 2026). The rim light is a lilac copy of her
 * silhouette, a little larger and blurred, drawn behind her; the underlighting is a second, smaller glow under her neck.
 */
const RIM_SCALE = 1.04;
const RIM_BLUR = 2.5;
const RIM_OPACITY = 0.75;
const UNDER_CENTER_Y = 0.78;
const UNDER_RADIUS = 0.3;
const UNDER_PEAK = 0.55;
/** Her neck fades out over this stretch of the slot's height, so it does not end in a flat cut. */
const NECK_MASK = alphaStops([
  [0, 1],
  [0.64, 1],
  [0.84, 0],
]);

/** The rim light's copy of her head has no effect layers (`FX_Question`, `FX_Joy_Lines`, ...): the edge light follows Lyra, not the question mark or the lines around her (Lars, 6 December 2026). */
type ArtKey = MascotFraming | 'rim';

function jsonOf(key: ArtKey) {
  if (key !== 'rim') return mascotArtwork(key).json;
  const doc = JSON.parse(mascotArtwork('head').json) as { layers: { nm?: string }[] };
  doc.layers = doc.layers.filter((layer) => !layer.nm?.startsWith('FX_'));
  return JSON.stringify(doc);
}

/** Parsing the art costs a few milliseconds, so each file is parsed once, the first time a slot needs it. */
const animations = new Map<ArtKey, SkSkottieAnimation | null>();
function animationOf(key: ArtKey) {
  if (!animations.has(key)) animations.set(key, Skia.Skottie.Make(jsonOf(key)));
  return animations.get(key) ?? null;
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

interface AvatarLayersProps {
  side: number;
  art: ReturnType<typeof mascotArtwork>;
  animation: SkSkottieAnimation;
  frame: SharedValue<number>;
  /** Colors come in as props: nothing inside a Skia `Canvas` sees React context, so `useTheme` would throw there. */
  glowColor: string;
  rimColor: string;
}

/**
 * Her head on Home, back to front: the ambient glow, the underlighting, her rim light and then the head with its neck faded
 * out (Lars's sketch 5, 6 December 2026). Two drawing layers, not one: the glows, then the head masked only at the neck.
 */
function AvatarLayers({ side, art, animation, frame, glowColor, rimColor }: AvatarLayersProps) {
  const glow = useMemo(() => fadeStops(16, GLOW_SOLID, rgbOf(glowColor), GLOW_PEAK), [glowColor]);
  const under = useMemo(() => fadeStops(12, 0, rgbOf(glowColor), UNDER_PEAK), [glowColor]);
  // Paints every pixel of her in one lilac and keeps her shape (alpha), ready to be blurred into an edge light.
  const rim = useMemo(() => {
    const [red, green, blue] = rgbOf(rimColor)
      .split(',')
      .map((channel) => Number(channel) / 255);
    return [0, 0, 0, 0, red, 0, 0, 0, 0, green, 0, 0, 0, 0, blue, 0, 0, 0, 1, 0];
  }, [rimColor]);
  const rimArt = animationOf('rim');
  const fit = [
    { translateX: side * ((1 - AVATAR_ART) / 2 - AVATAR_ART * AVATAR_CAMERA_SHIFT) },
    { translateY: side * ((1 - AVATAR_ART) / 2 + AVATAR_DROP) },
    { scale: (side * AVATAR_ART) / art.side },
  ];
  const aroundHead = [
    { translateX: side / 2 },
    { translateY: side * GLOW_CENTER_Y },
    { scale: RIM_SCALE },
    { translateX: -side / 2 },
    { translateY: -side * GLOW_CENTER_Y },
  ];
  return (
    <>
      <Rect x={0} y={0} width={side} height={side}>
        <RadialGradient
          c={vec(side / 2, side * GLOW_CENTER_Y)}
          r={side * GLOW_CENTER_Y}
          colors={glow.colors}
          positions={glow.positions}
        />
      </Rect>
      <Rect x={0} y={0} width={side} height={side}>
        <RadialGradient
          c={vec(side / 2, side * UNDER_CENTER_Y)}
          r={side * UNDER_RADIUS}
          colors={under.colors}
          positions={under.positions}
        />
      </Rect>
      <Group layer>
        {rimArt !== null && (
          <Group
            opacity={RIM_OPACITY}
            transform={aroundHead}
            layer={
              <Paint>
                <ColorMatrix matrix={rim} />
                <Blur blur={RIM_BLUR} />
              </Paint>
            }
          >
            <Group transform={fit}>
              <Skottie animation={rimArt} frame={frame} />
            </Group>
          </Group>
        )}
        <Group transform={fit}>
          <Skottie animation={animation} frame={frame} />
        </Group>
        <Rect x={0} y={0} width={side} height={side} blendMode="dstIn">
          <LinearGradient
            start={vec(0, 0)}
            end={vec(0, side)}
            colors={NECK_MASK.colors}
            positions={NECK_MASK.positions}
          />
        </Rect>
      </Group>
    </>
  );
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
        avatar ? (
          <AvatarLayers
            side={side}
            art={art}
            animation={animation}
            frame={frame}
            glowColor={colors.primary}
            rimColor={colors.starLearning}
          />
        ) : (
          <Group transform={[{ scale: side / art.side }]}>
            <Skottie animation={animation} frame={frame} />
          </Group>
        )
      )}
    </Canvas>
  );
}
