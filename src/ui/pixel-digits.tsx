import { Canvas, Path } from '@shopify/react-native-skia';

import { digitsPath, GLYPH_HEIGHT, GLYPH_WIDTH } from './pixel-glyphs';
import { pixelDigits as colors } from './theme';

/** Each band of the face and the row it ends before, from the top. */
const BANDS = [
  { color: colors.top, from: 0, to: 2 },
  { color: colors.middle, from: 2, to: 5 },
  { color: colors.bottom, from: 5, to: GLYPH_HEIGHT },
];

interface PixelDigitsProps {
  /** What to draw: digits only. */
  value: string;
  /** The side of one pixel, in dp. */
  cell: number;
}

/**
 * A number in big pixel digits, lit from the top over two hard shadows (design/DESIGN.md §14, Contrarreloj). It is a
 * picture: the view around it says the number to a screen reader.
 */
export function PixelDigits({ value, cell }: PixelDigitsProps) {
  const depth = cell / 3;
  const face = digitsPath(value, cell);
  return (
    <Canvas style={{ width: (value.length * (GLYPH_WIDTH + 1) - 1) * cell, height: GLYPH_HEIGHT * cell + 2 * depth }}>
      <Path path={face} color={colors.shade} transform={[{ translateY: 2 * depth }]} antiAlias={false} />
      <Path path={face} color={colors.lip} transform={[{ translateY: depth }]} antiAlias={false} />
      {BANDS.map(({ color, from, to }) => (
        <Path key={from} path={digitsPath(value, cell, from, to)} color={color} antiAlias={false} />
      ))}
    </Canvas>
  );
}
