import { Canvas, Group, Path } from '@shopify/react-native-skia';

import { size as sizes } from './theme';

interface IconShape {
  /** Duotone soft fill, drawn at 25% of the icon color unless `solid`. */
  fill?: string;
  /** Draw the fill at full strength (a filled star). */
  solid?: boolean;
  /** 2dp rounded strokes in the icon color. */
  strokes: readonly string[];
}

const STAR = 'M12 4.5 L14.2 9.3 L19.4 9.9 L15.5 13.4 L16.6 18.6 L12 16 L7.4 18.6 L8.5 13.4 L4.6 9.9 L9.8 9.3 Z';
const STAR_LEFT_HALF = 'M12 4.5 L9.8 9.3 L4.6 9.9 L8.5 13.4 L7.4 18.6 L12 16 Z';
const RING = 'M12 1.5 A10.5 10.5 0 1 1 11.99 1.5';

// Drawn for Lyra on a 24dp grid (design/DESIGN.md §5); license: made for Lyra, see assets/icons/LICENSE.md.
const shapes = {
  check: { strokes: ['M5 12.5 L9.5 17 L19 7.5'] },
  close: { strokes: ['M6 6 L18 18', 'M18 6 L6 18'] },
  chevronLeft: { strokes: ['M14.5 6 L8.5 12 L14.5 18'] },
  chevronRight: { strokes: ['M9.5 6 L15.5 12 L9.5 18'] },
  speaker: {
    fill: 'M4 9.5 H7.5 L12 5.5 V18.5 L7.5 14.5 H4 Z',
    strokes: [
      'M4 9.5 H7.5 L12 5.5 V18.5 L7.5 14.5 H4 Z',
      'M15.5 9 A4.5 4.5 0 0 1 15.5 15',
      'M18.5 6.5 A8 8 0 0 1 18.5 17.5',
    ],
  },
  // The four learning states (design/DESIGN.md §5): outline, half filled, filled, and filled with a ring.
  star: { strokes: [STAR] },
  starHalf: { fill: STAR_LEFT_HALF, solid: true, strokes: [STAR] },
  starFilled: { fill: STAR, solid: true, strokes: [STAR] },
  starMastered: { fill: STAR, solid: true, strokes: [STAR, RING] },
} satisfies Record<string, IconShape>;

export type IconName = keyof typeof shapes;

const GRID = 24;
const STROKE_WIDTH = 2;
const FILL_OPACITY = 0.25;

interface IconProps {
  name: IconName;
  color: string;
  size?: number;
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
