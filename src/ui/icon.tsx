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

// The streak's flame (design/DESIGN.md §5): a rounded teardrop with a smaller flame inside.
export const FLAME = 'M12 2.5 C13 6.5 18.5 9.5 18.5 14.5 A6.5 6.5 0 0 1 5.5 14.5 C5.5 11.5 7 9.5 8.5 8.5 C8.7 10.3 9.4 11.2 10.4 11.5 C9.8 8.2 10.4 5 12 2.5 Z';
export const FLAME_CORE = 'M12 12.5 C12.7 14.2 15 15.2 15 17.2 A3 3 0 0 1 9 17.2 C9 15.4 11 14.6 12 12.5 Z';

// Drawn for Lyra on a 24dp grid (design/DESIGN.md §5); license: made for Lyra, see assets/icons/LICENSE.md.
const shapes = {
  check: { strokes: ['M5 12.5 L9.5 17 L19 7.5'] },
  close: { strokes: ['M6 6 L18 18', 'M18 6 L6 18'] },
  chevronLeft: { strokes: ['M14.5 6 L8.5 12 L14.5 18'] },
  chevronRight: { strokes: ['M9.5 6 L15.5 12 L9.5 18'] },
  chevronDown: { strokes: ['M6 9.5 L12 15.5 L18 9.5'] },
  // A funnel.
  filter: {
    fill: 'M3.5 5 H20.5 L14 13 V19 L10 17 V13 Z',
    strokes: ['M3.5 5 H20.5 L14 13 V19 L10 17 V13 Z'],
  },
  arrowRight: { strokes: ['M5 12 H19', 'M13 6 L19 12 L13 18'] },
  // A circled "i": information about what is on the screen.
  info: { strokes: ['M12 3.5 A8.5 8.5 0 1 1 11.99 3.5', 'M12 11 V16.5', 'M12 7.6 L12 7.7'] },
  // A key (llave): a round bow, a stem and two teeth.
  key: {
    fill: 'M8 11.5 A3.5 3.5 0 1 1 7.99 11.5 Z',
    strokes: ['M8 11.5 A3.5 3.5 0 1 1 7.99 11.5', 'M10.5 13 L19 4.5', 'M16 7.5 L18.5 10', 'M13.5 10 L15.5 12'],
  },
  // The tab bar's five destinations; `filled` draws the active one (design/DESIGN.md §13).
  home: {
    fill: 'M4 10.5 L12 4 L20 10.5 V19.5 H4 Z',
    strokes: ['M4 10.5 L12 4 L20 10.5 V19.5 H4 Z'],
  },
  book: {
    fill: 'M12 6.5 C10 5 7 4.8 4 5.5 V18.5 C7 17.8 10 18 12 19.5 C14 18 17 17.8 20 18.5 V5.5 C17 4.8 14 5 12 6.5 Z',
    strokes: [
      'M12 6.5 C10 5 7 4.8 4 5.5 V18.5 C7 17.8 10 18 12 19.5 C14 18 17 17.8 20 18.5 V5.5 C17 4.8 14 5 12 6.5 Z',
      'M12 6.5 V19.5',
    ],
  },
  target: {
    // The second circle runs the other way, so it cuts a gap and the filled icon keeps its rings.
    fill: 'M12 4 A8 8 0 1 1 11.99 4 Z M12 5.2 A6.8 6.8 0 1 0 12.01 5.2 Z M12 8.5 A3.5 3.5 0 1 1 11.99 8.5 Z',
    strokes: ['M12 4 A8 8 0 1 1 11.99 4', 'M12 8.5 A3.5 3.5 0 1 1 11.99 8.5'],
  },
  trophy: {
    fill: 'M7.5 4.5 H16.5 V10 A4.5 4.5 0 0 1 7.5 10 Z',
    strokes: [
      'M7.5 4.5 H16.5 V10 A4.5 4.5 0 0 1 7.5 10 Z',
      'M7.5 6.5 H4.5 C4.5 9.5 6 11 8 11',
      'M16.5 6.5 H19.5 C19.5 9.5 18 11 16 11',
      'M12 14.5 V19.5',
      'M8.5 19.5 H15.5',
    ],
  },
  people: {
    fill: 'M9 5 A3.5 3.5 0 1 1 8.99 5 Z M3 19.5 C3 15.5 5.5 14 9 14 C12.5 14 15 15.5 15 19.5 Z',
    strokes: [
      'M9 5 A3.5 3.5 0 1 1 8.99 5',
      'M3 19.5 C3 15.5 5.5 14 9 14 C12.5 14 15 15.5 15 19.5',
      'M16 5.5 A3 3 0 0 1 16 11.5',
      'M17.5 14.5 C19.8 15.2 21 16.8 21 19.5',
    ],
  },
  person: {
    fill: 'M12 4.5 A3.8 3.8 0 1 1 11.99 4.5 Z M5 19.5 C5 15 8 13.8 12 13.8 C16 13.8 19 15 19 19.5 Z',
    strokes: ['M12 4.5 A3.8 3.8 0 1 1 11.99 4.5', 'M5 19.5 C5 15 8 13.8 12 13.8 C16 13.8 19 15 19 19.5'],
  },
  // A stopwatch, for Contrarreloj: its face, the hand, the button on top and one at the side.
  stopwatch: {
    fill: 'M12 6.5 A7 7 0 1 1 11.99 6.5 Z',
    strokes: ['M12 6.5 A7 7 0 1 1 11.99 6.5', 'M12 13.5 V9.5', 'M10 3.5 H14', 'M12 3.5 V6.5', 'M17.5 7.5 L19 6'],
  },
  lock: {
    fill: 'M5.5 10.5 H18.5 V20 H5.5 Z',
    strokes: ['M5.5 10.5 H18.5 V20 H5.5 Z', 'M8.5 10.5 V8 A3.5 3.5 0 0 1 15.5 8 V10.5'],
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
    fill: 'M4 15.5 C4 9.5 7 6 11 6 C15 6 18 9.5 18 15.5 Z',
    strokes: [
      'M4 15.5 C4 9.5 7 6 11 6 C15 6 18 9.5 18 15.5 Z',
      'M18 12.5 C18.3 11 19.2 10.3 20.2 10.3 C21.4 10.3 22.2 11.2 22.2 12.4 C22.2 13.8 21.2 14.8 19.8 14.8 H18',
      'M7.5 15.5 L6.5 19',
      'M14.5 15.5 L15.5 19',
      'M4 14.5 L2 16',
    ],
  },
  // Perfil's rows (design/DESIGN.md §14 Profile): statistics as bars, the reminder as a bell, headphones for the listening
  // games, a moon for the theme, a note for sounds, a phone for vibration and steps for the level test.
  chart: { strokes: ['M5.5 19.5 V12.5', 'M12 19.5 V5', 'M18.5 19.5 V9.5'] },
  bell: {
    fill: 'M6 16.5 V11 A6 6 0 0 1 18 11 V16.5 L19.5 18 H4.5 Z',
    strokes: ['M6 16.5 V11 A6 6 0 0 1 18 11 V16.5 L19.5 18 H4.5 Z', 'M10 20.5 H14'],
  },
  headphones: {
    fill: 'M4.5 14 H7.5 V19.5 H4.5 Z M16.5 14 H19.5 V19.5 H16.5 Z',
    strokes: ['M4.5 14 V12 A7.5 7.5 0 0 1 19.5 12 V14', 'M4.5 14 H7.5 V19.5 H4.5 Z', 'M16.5 14 H19.5 V19.5 H16.5 Z'],
  },
  moon: {
    fill: 'M19 14.5 A8 8 0 1 1 9.5 5 A6.5 6.5 0 0 0 19 14.5 Z',
    strokes: ['M19 14.5 A8 8 0 1 1 9.5 5 A6.5 6.5 0 0 0 19 14.5 Z'],
  },
  note: {
    strokes: [
      'M9.5 18 V6.5 L18.5 4.5 V16',
      'M9.5 18 A2.5 2.5 0 1 1 4.5 18 A2.5 2.5 0 1 1 9.5 18',
      'M18.5 16 A2.5 2.5 0 1 1 13.5 16 A2.5 2.5 0 1 1 18.5 16',
    ],
  },
  phone: {
    fill: 'M8 4.5 H16 V19.5 H8 Z',
    strokes: ['M8 4.5 H16 V19.5 H8 Z', 'M4.5 9 V15', 'M19.5 9 V15'],
  },
  steps: { strokes: ['M4 19 H9 V14 H14 V9 H19 V5'] },
  // A picture: its frame, the sun and the hill, for choosing a photo.
  image: {
    fill: 'M4 5.5 H20 V18.5 H4 Z',
    strokes: ['M4 5.5 H20 V18.5 H4 Z', 'M4 16 L9 11.5 L13 15.5 L15.5 13.5 L20 17.5', 'M16 9.2 L16 9.3'],
  },
  // The flame in one color, where the streak's own colors would not read: on a medal.
  flame: { fill: FLAME, solid: true, strokes: [FLAME] },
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
const STROKE_WIDTH = 2;
const FILL_OPACITY = 0.25;

interface IconProps {
  name: IconName;
  color: string;
  size?: number;
  /** Draws the soft fill at full strength: a tab's active icon. */
  filled?: boolean;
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

/**
 * An icon as Skia draws it, `size` dp square with its top left at the origin. Only for use inside a `Canvas`, so what
 * has other drawing behind the icon needs one canvas, not two.
 */
export function IconDrawing({ name, color, size = sizes.iconMd, filled = false }: IconProps) {
  const shape: IconShape = shapes[name];
  return (
    <Group transform={[{ scale: size / GRID }]}>
      {shape.fill !== undefined && <Path path={shape.fill} color={color} opacity={filled || shape.solid ? 1 : FILL_OPACITY} />}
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
  );
}

/** A decorative duotone icon. Hidden from screen readers: the control around it carries the label. */
export function Icon(props: IconProps) {
  const side = props.size ?? sizes.iconMd;
  return (
    <Canvas
      style={{ width: side, height: side }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <IconDrawing {...props} />
    </Canvas>
  );
}
