import { Canvas, Group, Path } from '@shopify/react-native-skia';
import { Image } from 'react-native';

import { size as sizes } from './theme';
import { topicArt } from './topic-art';

const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;

// Drawn for Lyra on a 48dp grid (design/DESIGN.md §5, Group icons); license: made for Lyra, see assets/icons/LICENSE.md.
// Filled with the even-odd rule: a shape inside another is a hole, so shapes side by side must not overlap.
const shapes = {
  people: `${circle(16, 14, 7)} M4 41 C4 31 9 25 16 25 C23 25 28 31 28 41 Z ${circle(35, 17, 6)} M31 41 C31 35 30 31 28.5 28.5 C30 27 32 26 35 26 C41 26 45 32 45 41 Z`,
  heart: 'M24 42 C10 33 4 25 4 17 C4 11 9 6 15 6 C19 6 22 8 24 12 C26 8 29 6 33 6 C39 6 44 11 44 17 C44 25 38 33 24 42 Z',
  house: 'M24 5 L45 23 H39 V42 H29 V30 H19 V42 H9 V23 H3 Z',
  apple: 'M24 15 C20 11 10 11 8 19 C5 29 13 43 19 43 C21 43 22 42 24 42 C26 42 27 43 29 43 C35 43 43 29 40 19 C38 11 28 11 24 15 Z M23 12 C23 7 27 3 33 3 C33 8 29 12 23 12 Z',
  shirt: 'M17 6 C18 10 21 12 24 12 C27 12 30 10 31 6 L45 14 L40 24 L35 21 V42 H13 V21 L8 24 L3 14 Z',
  coin: `${circle(24, 24, 20)} M24 13 a4 4 0 0 1 4 4 V31 a4 4 0 0 1 -8 0 V17 a4 4 0 0 1 4 -4 Z`,
  book: 'M22 13 C18 8 10 7 4 9 V39 C10 37 18 38 22 42 Z M26 13 C30 8 38 7 44 9 V39 C38 37 30 38 26 42 Z',
  bubble: 'M10 7 H38 C42 7 45 10 45 14 V28 C45 32 42 35 38 35 H22 L11 44 V35 H10 C6 35 3 32 3 28 V14 C3 10 6 7 10 7 Z',
  bulb: 'M24 4 C15 4 9 10 9 18 C9 24 12 27 15 30 C17 32 17 34 17 35 H31 C31 34 31 32 33 30 C36 27 39 24 39 18 C39 10 33 4 24 4 Z M18 38 H30 V40 C30 43 27 45 24 45 C21 45 18 43 18 40 Z',
  clock: `${circle(24, 24, 20)} M22 12 H26 V23 L34 29 L31.6 32.2 L22 25 Z`,
  pin: `M24 45 C14 33 9 26 9 19 C9 10 16 4 24 4 C32 4 39 10 39 19 C39 26 34 33 24 45 Z ${circle(24, 19, 6)}`,
  leaf: 'M9 39 C6 20 20 6 43 6 C43 28 30 42 12 40 L8 45 L5 42 Z M12 36 L15 39 L32 19 Z',
  cloud: `${circle(35, 11, 7)} M13 42 C7 42 3 38 3 33 C3 28 7 24 12 24 C13 18 18 14 24 14 C31 14 36 19 36 26 C41 26 45 29 45 34 C45 39 41 42 36 42 Z`,
  note: 'M18 8 L42 4 V32 C42 37 38 40 34 40 C30 40 27 38 27 35 C27 32 31 29 37 30 V14 L23 16.5 V37 C23 42 19 45 15 45 C11 45 8 43 8 40 C8 37 12 34 18 35 Z',
  shapes: `${circle(24, 13, 10)} M5 28 H21 V44 H5 Z M35 27 L45 44 H25 Z`,
  target: 'M26 6 H42 V42 H26 V36 H36 V12 H26 Z M4 21 H18 V12 L32 24 L18 36 V27 H4 Z',
  calendar: 'M12 4 H18 V9 H30 V4 H36 V9 H39 C42 9 44 11 44 14 V40 C44 43 42 45 39 45 H9 C6 45 4 43 4 40 V14 C4 11 6 9 9 9 H12 Z M10 20 V38 H38 V20 Z M27 27 H34 V34 H27 Z',
  link: `${circle(13, 24, 11)} ${circle(13, 24, 5)} ${circle(35, 24, 11)} ${circle(35, 24, 5)}`,
  sizes: `${circle(10, 34, 7)} ${circle(31, 22, 14)}`,
  bolt: 'M28 3 L8 28 H21 L18 45 L40 19 H26 Z',
  // For a group whose pack names no icon, or one this version does not know.
  plain: circle(24, 24, 18),
} as const;

type GroupIconName = keyof typeof shapes;

export const isGroupIcon = (name: string | null): name is GroupIconName => name !== null && Object.hasOwn(shapes, name);

const GRID = 48;
const OUTLINE_WIDTH = 2.5;

/**
 * A group's icon as Skia draws it, `side` dp square with its top left at the origin. Only for use inside a `Canvas`, so
 * a card can draw it on the same canvas as what is behind it.
 */
export function GroupIconShape({
  name,
  color,
  outline = false,
  side,
}: {
  name: string | null;
  color: string;
  outline?: boolean;
  side: number;
}) {
  return (
    <Group transform={[{ scale: side / GRID }]}>
      <Path
        path={shapes[isGroupIcon(name) ? name : 'plain']}
        color={color}
        fillType="evenOdd"
        style={outline ? 'stroke' : 'fill'}
        strokeWidth={OUTLINE_WIDTH}
        strokeJoin="round"
      />
    </Group>
  );
}

/** How much of the art shows for a group not started yet. */
const UNSTARTED = 0.45;

/**
 * A group's decorative icon: its pixel art, or the drawn shape for an icon without art, in `color`. `outline` marks a group
 * not started. The tile around it carries the label.
 */
export function GroupIcon({
  name,
  color,
  outline = false,
  size: side = sizes.groupIcon,
  drawn = false,
}: {
  name: string | null;
  color: string;
  outline?: boolean;
  size?: number;
  /** The drawn shape even when the icon has art: a review of the path wears the clock the path draws. */
  drawn?: boolean;
}) {
  const art = drawn ? null : topicArt(name);
  if (art !== null) return <Image source={art} style={{ width: side, height: side, opacity: outline ? UNSTARTED : 1 }} />;
  return (
    <Canvas
      style={{ width: side, height: side }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <GroupIconShape name={name} color={color} outline={outline} side={side} />
    </Canvas>
  );
}
