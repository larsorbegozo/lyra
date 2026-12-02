import { Blur, Canvas, Circle, ColorMatrix, Group, Rect, RoundedRect } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';

import { flagColors as c, radius } from './theme';

// The flags are public-domain designs, drawn for Lyra on a 60×40 grid and simplified to read at 28dp (the United States
// flag has no stars at this size). Each fills the whole grid; the frame around it rounds the corners.
const GRID = { width: 60, height: 40 } as const;

const stripes = (colors: readonly string[], across: boolean) =>
  colors.map((color, i) => {
    const share = (across ? GRID.width : GRID.height) / colors.length;
    return across ? (
      <Rect key={i} x={i * share} y={0} width={share} height={GRID.height} color={color} />
    ) : (
      <Rect key={i} x={0} y={i * share} width={GRID.width} height={share} color={color} />
    );
  });

const designs = {
  us: () => (
    <>
      {stripes(
        Array.from({ length: 13 }, (_, i) => (i % 2 === 0 ? c.usRed : c.white)),
        false,
      )}
      <Rect x={0} y={0} width={24} height={21.5} color={c.usBlue} />
    </>
  ),
  pt: () => (
    <>
      <Rect x={0} y={0} width={24} height={GRID.height} color={c.ptGreen} />
      <Rect x={24} y={0} width={36} height={GRID.height} color={c.ptRed} />
      <Circle cx={24} cy={20} r={9} color={c.ptYellow} />
      <Circle cx={24} cy={20} r={6} color={c.ptRed} />
      <RoundedRect x={21} y={16} width={6} height={8} r={2} color={c.white} />
    </>
  ),
  fr: () => <>{stripes([c.frBlue, c.white, c.frRed], true)}</>,
  it: () => <>{stripes([c.itGreen, c.white, c.itRed], true)}</>,
  de: () => <>{stripes([c.deBlack, c.deRed, c.deGold], false)}</>,
} as const satisfies Record<string, () => ReactNode>;

export type FlagName = keyof typeof designs;

/** Whether the app can draw a flag key that came from data (a pack, the list of languages to come). */
export const isFlag = (name: string | null): name is FlagName => name !== null && Object.hasOwn(designs, name);

// Grey from the colors' luminance, for a language that is not here yet.
const GREY = [
  0.2126, 0.7152, 0.0722, 0, 0, 0.2126, 0.7152, 0.0722, 0, 0, 0.2126, 0.7152, 0.0722, 0, 0, 0, 0, 0, 0.6, 0,
] as const;
const MUTED_BLUR = 1.5;
const EDGE_WIDTH = 1;
/** Flags are a little narrower than 3:2, so a short one still reads at 28dp. */
export const FLAG_ASPECT = 1.4;

interface FlagProps {
  /** A flag key from data. A key the app does not know gets a plain mark in `plain`. */
  name: string | null;
  width: number;
  /** The hairline around it, so a white field still has an edge on any background. */
  edge: string;
  /** The color of the plain mark. */
  plain: string;
  /** Blurred and grey: a language still to come. */
  muted?: boolean;
}

/** A language's flag, decoration only: whatever shows it names the language in words. */
export function Flag({ name, width, edge, plain, muted = false }: FlagProps) {
  const height = Math.round(width / FLAG_ASPECT);
  const corner = Math.min(radius.sm, height / 4);
  const frame = { rect: { x: 0, y: 0, width, height }, rx: corner, ry: corner };
  return (
    <Canvas
      style={{ width, height }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Group clip={frame}>
        {isFlag(name) ? (
          <Group transform={[{ scaleX: width / GRID.width }, { scaleY: height / GRID.height }]}>
            {muted && <Blur blur={MUTED_BLUR} />}
            {muted && <ColorMatrix matrix={[...GREY]} />}
            {designs[name]()}
          </Group>
        ) : (
          <Rect x={0} y={0} width={width} height={height} color={plain} />
        )}
      </Group>
      <RoundedRect
        x={EDGE_WIDTH / 2}
        y={EDGE_WIDTH / 2}
        width={width - EDGE_WIDTH}
        height={height - EDGE_WIDTH}
        r={corner}
        color={edge}
        style="stroke"
        strokeWidth={EDGE_WIDTH}
      />
    </Canvas>
  );
}
