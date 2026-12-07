import { Group, Path } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import type { RevealStep } from '@/core/constellation';

import { StarMark } from './star-mark';
import type { StarColors } from './star-mark';

/** What the results screen animates: the stars a session brightened, and one value that runs from 0 to 1 across them. */
export interface Reveal {
  steps: readonly RevealStep[];
  progress: SharedValue<number>;
}

/** Where a step sits in the whole reveal, from 0 to 1: the steps take equal slots, one after another. */
interface Slot {
  start: number;
  end: number;
}

const slotOf = (index: number, count: number): Slot => ({ start: index / count, end: (index + 1) / count });

interface Point {
  x: number;
  y: number;
}

/** A step with lines spends this share of its slot drawing them, then lights the star in the rest. */
const LINE_SHARE = 0.5;

/** How far, from 0 to 1, `value` has got between `from` and `to`. */
export const between = (value: number, from: number, to: number): number => {
  'worklet';
  return Math.min(1, Math.max(0, (value - from) / (to - from)));
};

interface RevealedStarProps {
  x: number;
  y: number;
  step: RevealStep;
  slot: Slot;
  progress: SharedValue<number>;
  colors: StarColors;
}

/** A star that cross-fades from how bright it was to how bright it is now, after its line has been drawn. */
function RevealedStar({ x, y, step, slot, progress, colors }: RevealedStarProps) {
  const litFrom = slot.start + (step.lines.length === 0 ? 0 : LINE_SHARE) * (slot.end - slot.start);
  const lit = useDerivedValue(() => between(progress.value, litFrom, slot.end));
  const dimmer = useDerivedValue(() => 1 - lit.value);
  return (
    <>
      <Group opacity={dimmer}>
        <StarMark x={x} y={y} look={step.from} colors={colors} />
      </Group>
      <Group opacity={lit}>
        <StarMark x={x} y={y} look={step.to} colors={colors} />
      </Group>
    </>
  );
}

interface RevealedLineProps {
  /** An SVG path of one line of the small constellation this step finishes. */
  path: string;
  slot: Slot;
  progress: SharedValue<number>;
  color: string;
  width: number;
  opacity: number;
}

/** A line that draws itself in the first part of its step's slot. */
function RevealedLine({ path, slot, progress, color, width, opacity }: RevealedLineProps) {
  const lineEnd = slot.start + LINE_SHARE * (slot.end - slot.start);
  const drawn = useDerivedValue(() => between(progress.value, slot.start, lineEnd));
  return <Path path={path} color={color} style="stroke" strokeWidth={width} opacity={opacity} start={0} end={drawn} />;
}

interface RevealLayerProps {
  reveal: Reveal;
  /** Where each star is on the canvas, in dp, by star id. */
  points: ReadonlyMap<string, Point>;
  colors: StarColors;
}

/** The lines the session added, each drawing itself in its step. Drawn under the stars. */
export function RevealedLines({
  reveal,
  points,
  colors,
  width,
  opacity,
}: RevealLayerProps & { width: number; opacity: number }) {
  return reveal.steps.flatMap((step, index) =>
    step.lines.map(([fromId, toId]) => {
      const from = points.get(fromId);
      const to = points.get(toId);
      if (from === undefined || to === undefined) return null;
      return (
        <RevealedLine
          key={`${fromId}>${toId}`}
          path={`M${from.x} ${from.y} L${to.x} ${to.y}`}
          slot={slotOf(index, reveal.steps.length)}
          progress={reveal.progress}
          color={colors.line}
          width={width}
          opacity={opacity}
        />
      );
    }),
  );
}

/** The stars the session brightened, each lighting in its step. */
export function RevealedStars({ reveal, points, colors }: RevealLayerProps) {
  return reveal.steps.map((step, index) => {
    const point = points.get(step.id);
    if (point === undefined) return null;
    return (
      <RevealedStar
        key={step.id}
        {...point}
        step={step}
        slot={slotOf(index, reveal.steps.length)}
        progress={reveal.progress}
        colors={colors}
      />
    );
  });
}
