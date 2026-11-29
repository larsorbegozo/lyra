import { Canvas, Group, Path } from '@shopify/react-native-skia';

import { pointedStar, UP } from './pointed-star';
import { size as sizes, useTheme } from './theme';

interface IconShape {
  /** Duotone soft fill, drawn at 25% of the icon color unless `solid`. */
  fill?: string;
  /** Draw the fill at full strength (a filled star). */
  solid?: boolean;
  /** 2dp rounded strokes in the icon color. */
  strokes: readonly string[];
}

// Drawn for Lyra on a 24dp grid (design/DESIGN.md §5); license: made for Lyra, see assets/icons/LICENSE.md.
const shapes = {
  check: { strokes: ['M5 12.5 L9.5 17 L19 7.5'] },
  close: { strokes: ['M6 6 L18 18', 'M18 6 L6 18'] },
  chevronLeft: { strokes: ['M14.5 6 L8.5 12 L14.5 18'] },
  chevronRight: { strokes: ['M9.5 6 L15.5 12 L9.5 18'] },
  // A key (llave): a round bow, a stem and two teeth.
  key: {
    fill: 'M8 11.5 A3.5 3.5 0 1 1 7.99 11.5 Z',
    strokes: ['M8 11.5 A3.5 3.5 0 1 1 7.99 11.5', 'M10.5 13 L19 4.5', 'M16 7.5 L18.5 10', 'M13.5 10 L15.5 12'],
  },
  speaker: {
    fill: 'M4 9.5 H7.5 L12 5.5 V18.5 L7.5 14.5 H4 Z',
    strokes: [
      'M4 9.5 H7.5 L12 5.5 V18.5 L7.5 14.5 H4 Z',
      'M15.5 9 A4.5 4.5 0 0 1 15.5 15',
      'M18.5 6.5 A8 8 0 0 1 18.5 17.5',
    ],
  },
  // A turtle, for the recording said slowly: a domed shell, a head, two legs and a tail.
  turtle: {
    fill: 'M4.5 15 C4.5 10 7.5 7 11 7 C14.5 7 17.5 10 17.5 15 Z',
    strokes: [
      'M4.5 15 C4.5 10 7.5 7 11 7 C14.5 7 17.5 10 17.5 15 Z',
      'M17.5 12.5 C17.8 10.8 18.8 10 20 10 C21.2 10 22 10.9 22 12 C22 13.3 21 14 19.5 14 H17.5',
      'M7.5 15 L6.5 18',
      'M14.5 15 L15.5 18',
      'M4.5 14 L2.5 15.5',
      'M8.5 10 L9.5 12.5 H12.5 L13.5 10',
    ],
  },
  // The four learning states, drawn like their stars in the sky (design/DESIGN.md §5, §9): an outline, a point, a
  // four-pointed star, and a four-pointed star with four short points between its own.
  stateNew: { strokes: ['M12 7.5 A4.5 4.5 0 1 1 11.99 7.5'] },
  stateLearning: { fill: 'M12 7 A5 5 0 1 1 11.99 7 Z', solid: true, strokes: [] },
  stateFamiliar: { fill: pointedStar(4, 10, 3, UP, 12), solid: true, strokes: [] },
  stateMastered: {
    fill: `${pointedStar(4, 11, 3, UP, 12)} ${pointedStar(4, 6.5, 2.2, UP + Math.PI / 4, 12)}`,
    solid: true,
    strokes: [],
  },
} satisfies Record<string, IconShape>;

export type IconName = keyof typeof shapes;

const GRID = 24;
// The streak's flame (design/DESIGN.md §5): a rounded teardrop with a smaller flame inside.
const FLAME = 'M12 2.5 C13 6.5 18.5 9.5 18.5 14.5 A6.5 6.5 0 0 1 5.5 14.5 C5.5 11.5 7 9.5 8.5 8.5 C8.7 10.3 9.4 11.2 10.4 11.5 C9.8 8.2 10.4 5 12 2.5 Z';
const FLAME_CORE = 'M12 12.5 C12.7 14.2 15 15.2 15 17.2 A3 3 0 0 1 9 17.2 C9 15.4 11 14.6 12 12.5 Z';
const STROKE_WIDTH = 2;
const FILL_OPACITY = 0.25;

interface IconProps {
  name: IconName;
  color: string;
  size?: number;
}

/** Lit and unlit differ in shape (filled or outline) as well as color. Decorative, like `Icon`. */
export function Flame({ lit, size = sizes.iconMd }: { lit: boolean; size?: number }) {
  const { colors } = useTheme();
  return (
    <Canvas
      style={{ width: size, height: size }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Group transform={[{ scale: size / GRID }]}>
        {lit ? (
          <>
            <Path path={FLAME} color={colors.star} />
            <Path path={FLAME_CORE} color={colors.starText} />
          </>
        ) : (
          <Path path={FLAME} color={colors.textMuted} style="stroke" strokeWidth={STROKE_WIDTH} strokeJoin="round" />
        )}
      </Group>
    </Canvas>
  );
}

/** A decorative duotone icon. Hidden from screen readers: the control around it carries the label. */
export function Icon({ name, color, size = sizes.iconMd }: IconProps) {
  const shape: IconShape = shapes[name];
  return (
    <Canvas
      style={{ width: size, height: size }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Group transform={[{ scale: size / GRID }]}>
        {shape.fill !== undefined && <Path path={shape.fill} color={color} opacity={shape.solid ? 1 : FILL_OPACITY} />}
        {shape.strokes.map((path) => (
          <Path
            key={path}
            path={path}
            color={color}
            style="stroke"
            strokeWidth={STROKE_WIDTH}
            strokeCap="round"
            strokeJoin="round"
          />
        ))}
      </Group>
    </Canvas>
  );
}
