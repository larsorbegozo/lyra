import type { ViewStyle } from 'react-native';

import { darkCategoryColors, darkPalette, gamePalette, gameRaised, gameRaisedShade, lightCategoryColors, lightPalette, profilePalette, resultsPalette, resultsRaised, signInPalette, signInPrimaryEdge, signInPrimaryShade, welcomePalette, welcomePrimaryShade } from './colors';
import type { CategoryColor, CategoryColorKey, ColorScheme, Palette, Raised } from './colors';
import { duration, ease, spring } from './motion';
import { elevationStyle, radius, size, space } from './layout';
import { gameTextStyles, nunitoTextStyles, textStyles } from './typography';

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
  /** The chosen segment of a `SegmentedControl` is filled, as in Perfil, not only outlined. */
  solidSelection: boolean;
  /** The raised pixel buttons of the games; null everywhere else, where buttons stay flat. */
  raised: (Record<keyof typeof gameRaised, ViewStyle> & { secondary?: ViewStyle }) | null;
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
    solidSelection: false,
    raised: null,
  };
}

export const lightTheme = createTheme('light', lightPalette, lightCategoryColors);
export const darkTheme = createTheme('dark', darkPalette, darkCategoryColors);

/** The pack's button, drawn rather than sliced from its PNGs, so it grows with the text inside. */
const raisedStyle = ({ face, edge, lip }: Raised): ViewStyle => ({
  experimental_backgroundImage: `linear-gradient(to bottom, ${face[0]}, ${face[1]})`,
  backgroundColor: face[1],
  borderColor: edge,
  borderWidth: 2,
  boxShadow: `0px 3px 0px 0px ${lip}, 0px 4px 0px 0px ${edge}, 0px 6px 0px 0px ${gameRaisedShade}`,
});

const gameFaces = {
  primary: raisedStyle(gameRaised.primary),
  idle: raisedStyle(gameRaised.idle),
  selected: raisedStyle(gameRaised.selected),
  correct: raisedStyle(gameRaised.correct),
  wrong: raisedStyle(gameRaised.wrong),
  panel: raisedStyle(gameRaised.panel),
};

export const gameTheme: Theme = {
  ...createTheme('dark', gamePalette, darkCategoryColors),
  text: gameTextStyles,
  raised: gameFaces,
};

/** The games' look on the screens after a session, with their own button faces. */
export const resultsTheme: Theme = {
  ...gameTheme,
  colors: resultsPalette,
  raised: { ...gameFaces, primary: raisedStyle(resultsRaised.primary), secondary: raisedStyle(resultsRaised.secondary) },
};

/** Perfil's look (§14 Profile): flat cards on violet night, in Nunito. */
export const profileTheme: Theme = {
  ...createTheme('dark', profilePalette, darkCategoryColors),
  text: nunitoTextStyles,
  solidSelection: true,
};

/** A sketch button: flat, a 2dp edge and a shade inside it. The other game faces come along for the type. */
const sketchFaces = (edge: string, shade: string) => ({
  ...gameFaces,
  primary: { borderColor: edge, borderWidth: 2, boxShadow: shade },
  secondary: { borderWidth: 2 },
});

/** The welcome's look (§14 Onboarding). */
export const welcomeTheme: Theme = {
  ...createTheme('light', welcomePalette, lightCategoryColors),
  text: nunitoTextStyles,
  raised: sketchFaces(welcomePalette.border, welcomePrimaryShade),
};

/** The sign-in form's look (§14 Cuenta). */
export const signInTheme: Theme = {
  ...createTheme('dark', signInPalette, darkCategoryColors),
  text: nunitoTextStyles,
  raised: sketchFaces(signInPrimaryEdge, signInPrimaryShade),
};
