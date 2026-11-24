import { type CategoryColor, type CategoryColorKey, type ColorScheme, type Palette } from './colors';
import { darkCategoryColors, darkPalette, lightCategoryColors, lightPalette } from './colors';
import { duration, ease, spring } from './motion';
import { elevationStyle, radius, size, space } from './layout';
import { textStyles } from './typography';

export interface Theme {
  scheme: ColorScheme;
  colors: Palette;
  category: Record<CategoryColorKey, CategoryColor>;
  text: typeof textStyles;
  space: typeof space;
  radius: typeof radius;
  size: typeof size;
  duration: typeof duration;
  ease: typeof ease;
  spring: typeof spring;
  elevation: Record<0 | 1 | 2, ReturnType<typeof elevationStyle>>;
}

function createTheme(scheme: ColorScheme, colors: Palette, category: Theme['category']): Theme {
  return {
    scheme,
    colors,
    category,
    text: textStyles,
    space,
    radius,
    size,
    duration,
    ease,
    spring,
    elevation: {
      0: elevationStyle(0, scheme, colors),
      1: elevationStyle(1, scheme, colors),
      2: elevationStyle(2, scheme, colors),
    },
  };
}

export const lightTheme = createTheme('light', lightPalette, lightCategoryColors);
export const darkTheme = createTheme('dark', darkPalette, darkCategoryColors);
