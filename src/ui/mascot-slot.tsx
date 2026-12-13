import { useEffect, useMemo, useRef } from 'react';
import {
  Blur,
  Canvas,
  ColorMatrix,
  Group,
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
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { fadeStops, rgbOf } from './radial-fade';
import { frameAt, mascotArtwork, transitionTo } from './mascot-poses';
import type { MascotFraming, MascotPose, Transition } from './mascot-poses';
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
/** Pushed down (up, when negative) by this share of the slot. */
const AVATAR_DROP = -0.02;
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
const UNDER_RADIUS = 0.22;
const UNDER_PEAK = 0.55;
/** Parsing the art costs a few milliseconds, so each file is parsed once, the first time a slot needs it. */
const animations = new Map<MascotFraming, SkSkottieAnimation | null>();
function animationOf(key: MascotFraming) {
  if (!animations.has(key)) animations.set(key, Skia.Skottie.Make(mascotArtwork(key).json));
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
 * Her head on Home, back to front: the ambient glow, the underlighting, her rim light and then the head (Lars's sketch 5,
 * 6 December 2026).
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
  const fit = [
    { translateX: side * ((1 - AVATAR_ART) / 2) },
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
          <Skottie animation={animation} frame={frame} />
        </Group>
      </Group>
      <Group transform={fit}>
        <Skottie animation={animation} frame={frame} />
      </Group>
    </>
  );
}

/**
 * The mascot's fixed-size frame (design/DESIGN.md §10, §11): Lyra playing one of her poses on a loop. The smallest size
 * (48dp) shows only her head. She is a Lottie file played by Skia on the UI thread; it stops if frames average over
 * 22 ms (§6), and with reduce motion she holds the middle of the pose. Art with ways in and out of a pose plays them on
 * a change of pose; art without them cuts (`transitionTo`). If the art cannot be read, the slot falls back to a Dominada word's star, as
 * before her art existed. Decoration, so a screen reader skips it.
 */
export function MascotSlot({ size: slot, pose = 'idle', avatar = false }: MascotSlotProps) {
  const { colors, size } = useTheme();
  const side = { sm: size.mascotSm, md: size.mascotMd, lg: size.mascotLg, home: size.mascotHome }[slot];
  const framing: MascotFraming = slot === 'sm' || avatar ? 'head' : 'body';
  const animation = animationOf(framing);
  const art = mascotArtwork(framing);
  const reduceMotion = useReducedMotion();
  const stopped = useFrameWatchdog(!reduceMotion && animation !== null);

  // What she plays now: the steps to the pose, then its loop. A shared value, so the UI thread reads it without React.
  const plan = useSharedValue<Transition>({ steps: [], loop: art.segments[pose] });
  const fps = art.fps;
  // Time, in ms, since the plan began. The frame is worked out from it, so segments chain with no jump between them.
  const clock = useSharedValue(0);
  const frame = useDerivedValue(() => {
    const { loop } = plan.value;
    if (reduceMotion || stopped.value) return Math.round((loop.from + loop.to) / 2);
    return frameAt(plan.value, clock.value, fps);
  });
  // The plan and the pose it leads to, as the JS side knows them. Refs, not state: nothing is drawn from them. They are
  // read instead of the shared value because `plan.get()` right after `plan.set()` still returns the old plan: a set reaches
  // the UI thread a moment later (found on a device, 6 December 2026).
  const current = useRef<{ pose: MascotPose; plan: Transition } | null>(null);

  useEffect(() => {
    if (animation === null) return;
    // On a change of pose, work out the way from wherever she is; otherwise the plan stands (and restarts, as it does
    // when reduce motion is switched).
    const previous = current.current;
    const next: Transition =
      previous === null
        ? { steps: [], loop: art.segments[pose] }
        : previous.pose === pose
          ? previous.plan
          : transitionTo(art, frameAt(previous.plan, clock.get(), fps), pose);
    current.current = { pose, plan: next };
    plan.set(next);
    if (reduceMotion) return;
    const lead = next.steps.reduce((total, step) => total + step.ms, 0);
    // A loop's last frame is its first, so it runs `from` to `to - 1` and starts again without showing either twice.
    const loopMs = ((next.loop.to - 1 - next.loop.from) / fps) * 1000;
    const looping = withRepeat(withTiming(lead + loopMs, { duration: loopMs, easing: Easing.linear }), -1);
    clock.set(0);
    clock.set(
      lead === 0 ? looping : withSequence(withTiming(lead, { duration: lead, easing: Easing.linear }), looping),
    );
    return () => cancelAnimation(clock);
  }, [pose, reduceMotion, animation, art, plan, clock, fps]);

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
      ) : avatar ? (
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
      )}
    </Canvas>
  );
}
