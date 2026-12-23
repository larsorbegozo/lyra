// Type scale from design/DESIGN.md §3. Sizes are sp and scale with the system font size (never turn that off).
import type { TextStyle } from 'react-native';

import bricolageBold from '../../../assets/fonts/BricolageGrotesque-Bold.ttf';
import figtreeBold from '../../../assets/fonts/Figtree-Bold.ttf';
import figtreeRegular from '../../../assets/fonts/Figtree-Regular.ttf';
import figtreeSemiBold from '../../../assets/fonts/Figtree-SemiBold.ttf';
import jersey10 from '../../../assets/fonts/Jersey10-Regular.ttf';
import nunitoBold from '../../../assets/fonts/Nunito-Bold.ttf';

/** The only six font files that ship (🔒); Nunito is Inicio's, the games' and Perfil's, Jersey 10 the onboarding's. Keys are the font family names used in styles. */
export const fontAssets = {
  'BricolageGrotesque-Bold': bricolageBold,
  'Figtree-Regular': figtreeRegular,
  'Figtree-SemiBold': figtreeSemiBold,
  'Figtree-Bold': figtreeBold,
  'Nunito-Bold': nunitoBold,
  'Jersey10-Regular': jersey10,
};

export type FontFamily = keyof typeof fontAssets;

export const textStyleNames = [
  'giantNumber',
  'heroNumber',
  'wordHero',
  'display',
  'sentence',
  'title',
  'heading',
  'body',
  'bodyStrong',
  'label',
  'caption',
  'tabLabel',
  'speech',
  'panelTitle',
] as const;
export type TextStyleName = (typeof textStyleNames)[number];

const style = (fontFamily: FontFamily, fontSize: number, lineHeight: number): TextStyle => ({
  fontFamily,
  fontSize,
  lineHeight,
});

export const textStyles: Record<TextStyleName, TextStyle> = {
  giantNumber: style('BricolageGrotesque-Bold', 128, 140),
  heroNumber: style('BricolageGrotesque-Bold', 40, 44),
  wordHero: style('BricolageGrotesque-Bold', 48, 54),
  display: style('BricolageGrotesque-Bold', 34, 40),
  sentence: style('BricolageGrotesque-Bold', 28, 36),
  title: style('BricolageGrotesque-Bold', 24, 30),
  heading: style('Figtree-Bold', 20, 26),
  body: style('Figtree-Regular', 16, 24),
  bodyStrong: style('Figtree-SemiBold', 16, 24),
  label: style('Figtree-SemiBold', 14, 20),
  caption: style('Figtree-Regular', 12, 16),
  tabLabel: style('Figtree-SemiBold', 12, 16),
  speech: style('Nunito-Bold', 14, 18),
  panelTitle: style('Nunito-Bold', 16, 22),
};

/** Every style in Nunito at its usual size, for the pixel-art Perfil (design/DESIGN.md §3). */
export const nunitoTextStyles = Object.fromEntries(
  textStyleNames.map((name) => [name, { ...textStyles[name], fontFamily: 'Nunito-Bold' }]),
) as Record<TextStyleName, TextStyle>;

/** The sign-in form's sizes, from its drawing: the title, the buttons' words and what is typed. */
export const signInTextStyles = {
  ...nunitoTextStyles,
  display: style('Nunito-Bold', 32, 40),
  label: style('Nunito-Bold', 18, 24),
  heading: style('Nunito-Bold', 17, 24),
  // The terms sentence and the errors.
  caption: style('Nunito-Bold', 14, 21),
};

/** Nunito for the pixel look of the games (design/DESIGN.md §3). */
export const gameTextStyles = {
  ...nunitoTextStyles,
  // The word asked and the answers are bigger in the pack's references.
  wordHero: style('Nunito-Bold', 60, 68),
  display: style('Nunito-Bold', 42, 50),
  sentence: style('Nunito-Bold', 32, 42),
  bodyStrong: style('Nunito-Bold', 19, 26),
};

/** The onboarding's: Jersey 10, a pixel face, for what is big, and Nunito for what is read (§14 Onboarding). */
export const onboardingTextStyles = {
  ...nunitoTextStyles,
  wordHero: style('Jersey10-Regular', 46, 50),
  display: style('Jersey10-Regular', 40, 44),
  // The words on the big buttons and the cards' names.
  bodyStrong: style('Jersey10-Regular', 28, 32),
  heading: style('Jersey10-Regular', 28, 32),
  body: style('Nunito-Bold', 16, 24),
  label: style('Nunito-Bold', 16, 22),
  caption: style('Nunito-Bold', 14, 20),
};

/** Numbers that count or change (timers, scores, stats) use tabular figures so they don't jitter. */
export const tabularNumbers: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * How far an answer tile or a screen title follows the system font size once even its smallest size would split a word,
 * tried in order. The last one should fit the longest word of a two-column tile on a 384dp-wide phone.
 */
export const splitWordFontScaleCaps = [1.6, 1.35, 1.15, 1] as const;

/** The styles of big text that shrinks instead of splitting a word, with the smallest size each gets before it wraps (sp). */
export const fitMinSize = {
  wordHero: 28,
  display: 20,
  title: 18,
} as const satisfies Partial<Record<TextStyleName, number>>;
