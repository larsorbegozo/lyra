// Color tokens from design/DESIGN.md §2. Values live only here (the lint rule allows literals in src/ui/theme).

export type ColorScheme = 'light' | 'dark';

export interface Palette {
  background: string;
  surface: string;
  /** `surface` one step lighter in dark mode (the elevation2 surface); the same as `surface` in light mode. */
  surfaceRaised: string;
  surfaceSunken: string;
  border: string;
  text: string;
  textMuted: string;
  /** Disabled labels. Disabled controls are exempt from contrast rules, so no pair is declared for it. */
  textDisabled: string;
  primary: string;
  /** Text and icons in the brand color on `background`, `surface` and `primarySoft` (equal to `primary` in light mode). */
  primaryText: string;
  primaryPressed: string;
  primarySoft: string;
  onPrimary: string;
  star: string;
  starText: string;
  correct: string;
  correctSoft: string;
  wrong: string;
  wrongSoft: string;
  hint: string;
  hintSoft: string;
  scrim: string;
  /** The word or sentence a game asks about. */
  headword: string;
  /** Constellation backgrounds: the sky is always night, also in light mode. */
  sky: string;
  /** Stars and the lines between them, drawn on `sky`. */
  starlight: string;
  /** A Nueva word's star (an outline), drawn on `sky`. */
  starNew: string;
  /** An Aprendiendo word's star, drawn on `sky`. */
  starLearning: string;
  /** A Familiar word's star, drawn on `sky` (a Dominada word's is `star`). */
  starFamiliar: string;
  /** Text and icons on a category's `tile` fill, the same in both schemes. */
  onTile: string;
  /**
   * The icon on a blob gradient in Palabras (design/DESIGN.md §2), the same in both schemes. Decoration next to the
   * group's name, so no contrast pair is declared for it.
   */
  onBlob: string;
  /** Text and icons that must read as "Familiar", matching its star. */
  familiarText: string;
}

/**
 * The violet of the app icon (design/DESIGN.md §5). The icon does not follow the theme, so it is one value; `app.json`
 * repeats it because it cannot read tokens (`tooling/native-art.test.ts`).
 */
export const iconViolet = '#6F5CFF';

/** The sky at the top of the splash art, behind the native splash too (§14 Start-up); `app.json` repeats it. */
export const splashSky = '#979DF4';

export const lightPalette: Palette = {
  background: '#FAF8F3',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  surfaceSunken: '#F2EFE7',
  border: '#E4E0D6',
  text: '#17152B',
  textMuted: '#5E5B73',
  textDisabled: '#A3A0B3',
  primary: '#5B4BE8',
  primaryText: '#5B4BE8',
  primaryPressed: '#4A3BD1',
  primarySoft: '#ECEAFD',
  onPrimary: '#FFFFFF',
  star: '#F5B83D',
  starText: '#8A5A00',
  headword: '#17152B',
  correct: '#0F7A52',
  correctSoft: '#E3F5EC',
  wrong: '#C42B33',
  wrongSoft: '#FCE8E8',
  hint: '#9E5A00',
  hintSoft: '#FFF1D6',
  scrim: 'rgba(23, 21, 43, 0.48)',
  sky: '#1C1A3A',
  starlight: '#F5F3FF',
  starNew: '#8E8AB8',
  starLearning: '#B7A9FF',
  starFamiliar: '#8FD8FF',
  onTile: '#17152B',
  onBlob: '#FFFFFF',
  familiarText: '#1A6E9A',
};

export const darkPalette: Palette = {
  background: '#121027',
  surface: '#1C1A36',
  surfaceRaised: '#24224A',
  surfaceSunken: '#0C0B1C',
  border: '#2E2B4D',
  text: '#F2F0FA',
  textMuted: '#A8A4C4',
  textDisabled: '#5D5A7A',
  primary: '#6C5DFA',
  primaryText: '#9185FF',
  primaryPressed: '#5D4EE6',
  primarySoft: '#2A2558',
  onPrimary: '#FFFFFF',
  star: '#FFD06B',
  starText: '#FFD06B',
  headword: '#F2F0FA',
  correct: '#3CCB8C',
  correctSoft: '#0F3326',
  wrong: '#FF6B70',
  wrongSoft: '#3A1619',
  hint: '#FFB547',
  hintSoft: '#3A2A0C',
  scrim: 'rgba(0, 0, 0, 0.6)',
  sky: '#0A0918',
  starlight: '#EDEBFF',
  starNew: '#8E8AB8',
  starLearning: '#B7A9FF',
  starFamiliar: '#8FD8FF',
  onTile: '#17152B',
  onBlob: '#FFFFFF',
  familiarText: '#8FD8FF',
};

/**
 * The pixel look of the games (design/DESIGN.md §14, Pixel look of the games): a night palette over Lars's scene, whose
 * top row is `background`.
 */
export const gamePalette: Palette = {
  ...darkPalette,
  background: '#1D104F',
  surface: '#3F2470',
  surfaceRaised: '#20123F',
  surfaceSunken: '#1A1039',
  border: '#9563BD',
  text: '#FFF8F3',
  textMuted: '#D9C8F7',
  primary: '#E09BFF',
  primaryText: '#F0B5FF',
  primaryPressed: '#CC7AFF',
  primarySoft: '#4A2383',
  onPrimary: '#29164C',
  starText: '#FFD06B',
  headword: '#FFEBC9',
  correct: '#87F1C0',
  correctSoft: '#1E4E57',
  wrong: '#FF99AF',
  wrongSoft: '#66294F',
  sky: '#1D104F',
};

/** What dims Contrarreloj's racetrack behind text and cards, clear over the track itself. */
export const raceShade = 'linear-gradient(to bottom, rgba(22, 6, 49, 0.27), rgba(37, 16, 70, 0.4) 65%, rgba(33, 10, 63, 0.4) 81%, rgba(33, 10, 63, 0) 91%)';

/** What the racetrack dims under while a run is being played. */
export const raceDim = 'rgba(16, 4, 34, 0.45)';

/** The big pixel digits: their face from the top, then the two shadows under them. */
export const pixelDigits = { top: '#FFF6CD', middle: '#FFDF84', bottom: '#FFBF5C', lip: '#BB5A46', shade: '#26072E' } as const;

/** A raised pixel button: its face's gradient (top to bottom), its edge and the edge of the lip under it. */
export interface Raised {
  face: readonly [string, string];
  edge: string;
  lip: string;
}

export const gameRaised = {
  primary: { face: ['#F0B5FF', '#CC7AFF'], edge: '#F7CDFF', lip: '#7828AA' },
  idle: { face: ['#513083', '#392063'], edge: '#A278D3', lip: '#29134D' },
  selected: { face: ['#9041C9', '#6822AE'], edge: '#F6C3FF', lip: '#6A2D9C' },
  correct: { face: ['#24585D', '#18424E'], edge: '#87F1C0', lip: '#155552' },
  wrong: { face: ['#7A375D', '#552447'], edge: '#FF99AF', lip: '#64244B' },
  // Not a button: the panel a new word's example sits on.
  panel: { face: ['#492678', '#321956'], edge: '#AC7ED8', lip: '#221043' },
} as const satisfies Record<string, Raised>;

/** The shadow the lip casts on the scene. */
export const gameRaisedShade = '#180E38';

/**
 * Their sky, measured on the mockup: the mountains' own top row down to where they end, then turning violet. `foot` is
 * the sky where the mountains stand on it, which their base fades into, from `footClear`.
 */
export const resultsSky = {
  gradient: 'linear-gradient(to bottom, #201759 30%, #261A55 40%, #2E1B58 52%, #361D61 75%, #3C2364)',
  top: '#201759',
  foot: '#261A55',
  footClear: 'rgba(38, 26, 85, 0)',
} as const;

/**
 * The screens after a session (§14, Session results, Lars's mockup of 13 December 2026): the games' palette with a
 * solid violet button and white on it.
 */
export const resultsPalette: Palette = { ...gamePalette, onPrimary: '#FFFFFF', correct: '#5FAE45' };
export const resultsRaised = {
  primary: { face: ['#AC55EC', '#8636C9'], edge: '#D9A6FF', lip: '#4E1D80' },
  secondary: { face: ['#4A2A74', '#38215C'], edge: '#9C6FC9', lip: '#221043' },
} as const satisfies Record<string, Raised>;
/** The pixel-art Perfil (§14 Profile, Lars's reference): always night, violet, with lilac borders. */
export const profilePalette: Palette = {
  ...resultsPalette,
  background: '#281353',
  sky: '#281353',
  surface: '#2F1665',
  surfaceSunken: '#1F0F45',
  border: '#B97BEB',
  // Dark enough for white on it and light enough to stand on the cards (contrast test).
  primary: '#9A47E6',
  primaryPressed: '#7C33C4',
  primarySoft: '#321666',
  onPrimary: '#FFFFFF',
  correct: gamePalette.correct,
};
/** Perfil's sky: the violet night, glowing low on the screen behind the forest. */
export const profileSky = 'linear-gradient(to bottom, #29144D, #301757 86%, #8A349D)';
/** Edges that melt into that sky: Perfil's banner, and whatever scrolls under a Perfil screen's title. */
export const profileFade = {
  top: 'linear-gradient(to bottom, #29144D, rgba(41, 20, 77, 0))',
  bottom: 'linear-gradient(to top, #2C154F, rgba(44, 21, 79, 0))',
} as const;
/** Estadísticas in Perfil's look (§14 Profile): the streak's own card, the week's bars and the words by state. */
export const profileStats = {
  streakCard: '#4D236B',
  gold: '#FFDA91',
  bar: '#C084FF',
  barToday: '#FFBB69',
  barEmpty: '#775492',
  mastered: '#FFDA91',
  familiar: '#83DFFF',
  learning: '#EE92FB',
} as const;
/** The onboarding (§14): Lars's violet night, the same in both themes. */
export const onboardingPalette: Palette = {
  ...gamePalette,
  background: '#140E39',
  sky: '#140E39',
  surface: '#2C1B59',
  surfaceRaised: '#2C1B59',
  border: '#8967BC',
  text: '#FFF6E6',
  textMuted: '#D9CCF5',
  primary: '#EDBAFF',
  primaryText: '#EDBAFF',
  primarySoft: '#49257A',
  onPrimary: '#281144',
  starText: '#FFDA8A',
};
/** Behind a step: the scene's own night, lifting a little low on the screen. */
export const onboardingSky = 'linear-gradient(to bottom, #140E39 50%, #211349 80%, #150D36)';
/** The scene's foot melts into that night. */
export const onboardingFade = 'linear-gradient(to bottom, rgba(20, 14, 57, 0), #140E39)';
/** The sign-in form (§14 Cuenta): night in both themes, lilac edges. */
export const signInPalette: Palette = {
  ...profilePalette,
  background: '#2D1856',
  sky: '#2D1856',
  surface: '#3F2C66',
  surfaceRaised: '#46306A',
  border: '#DDA4ED',
  text: '#FFEAD1',
  textMuted: '#ECD4F9',
  primary: '#D799FA',
  primaryPressed: '#C27FE8',
  primaryText: '#FFABE2',
  primarySoft: '#45296F',
  onPrimary: '#2B124E',
};
export const signInPrimaryEdge = '#F0BCFF';

/** The line between the languages still to come, in the language menu (design/DESIGN.md §14). */
export const languageRule = '#48295D';

/** The cream cards of those screens and what is written on them. */
export const paper = { face: '#FBEDE4', lip: '#A676B4', ink: '#2B1255', inkSoft: '#874A92', good: '#1F7A45', value: '#6B2CB0', track: '#E3CCD9' } as const;

/**
 * Home's horizon (design/DESIGN.md §2) in each theme, from the top. The first stop is where plain night ends and the
 * second where what is on the band does. Light turns through violet into paper; dark lights up in violet and fades into
 * its `background`.
 */
export const horizon = {
  light: {
    colors: [lightPalette.sky, '#2C2566', '#2C2566', '#8D83D8', lightPalette.background, lightPalette.background],
    positions: [0.66, 0.73, 0.81, 0.865, 0.915, 1],
  },
  dark: {
    colors: [darkPalette.sky, '#1B1648', '#3D2F94', '#2A2268', darkPalette.background],
    positions: [0.66, 0.74, 0.83, 0.91, 1],
  },
} as const satisfies Record<ColorScheme, { colors: readonly string[]; positions: readonly number[] }>;

/**
 * The night scene behind the five tabs (design/REDESIGN-2026-12.md): a violet sky with a moon, three ridges and pines. It
 * is night in both schemes, so these are fixed values. The ground fades into the dark `background`, which the tab bar
 * also fades into. Decoration only: no text is set on the ridges or pines, so no contrast pair is declared.
 */
export const nightScene = {
  skyTop: '#1B1245',
  skyMiddle: '#34207F',
  skyHorizon: '#5E37BD',
  moon: '#F7DCCB',
  moonGlow: 'rgba(247, 220, 203, 0.16)',
  ridgeFar: '#4A2D9E',
  ridgeMiddle: '#37217F',
  ridgeNear: '#27175F',
  pine: '#190F46',
  /** The tab bar's names: the tab in view and the others. */
  tabLabelActive: '#FFEBD6',
  tabLabel: '#F9DEFF',
  /** Lyra's speech bubble: a paper card on the night, with dark text. */
  bubble: '#FBEEE0',
  bubbleText: '#2B1A55',
  /** The top row of the pixel mountains on Inicio, so the sky carries on behind the status bar. */
  heroSky: '#201759',
  /** The parts counter on Inicio's course panel. */
  panelCount: '#F5CEF7',
  /** A topic's word count on Palabras. */
  topicCount: '#EBA6FF',
  /** The top row of every scene before a session (§14, Session intro), so its sky carries on above it on a tall screen. */
  sessionSky: '#241A5F',
  /** The same for the review's scene, whose sky is a little darker. */
  reviewSky: '#1E104B',
  /** And for Contrarreloj's. */
  contrarrelojSky: '#330C44',
  /** The flat night under the hero of Inicio and Palabras (lyra-packs/Lyra-Palabras/layout/screen.json). */
  flatSky: '#241858',
  /** The path's line on Inicio and its lighter edge. */
  route: '#9D5BE0',
  routeEdge: '#D9A8FF',
  /** The top row of the pixel valley, so its sky carries on up the course panel. */
  panelSky: '#2B1666',
  /** The top row of the pixel forest and summit, the same job for their zones. */
  zoneSky: '#291957',
  /** `darkPalette.background` with no opacity, the start of the ground's fade (a transparent stop must share its hue). */
  groundClear: 'rgba(18, 16, 39, 0)',
} as const;

/**
 * The half width of the horizon's ellipse, in screen widths. Wide, so it curves gently: a tighter curve brings the light
 * up under the words at the screen's sides (`contrast.test.ts` checks them).
 */
export const horizonHalfWidth = 2.5;

/** The fixed list of category color keys. A pack stores one of these keys, never a hex value. */
export const categoryColorKeys = ['coral', 'amber', 'lime', 'teal', 'sky', 'violet', 'magenta', 'cocoa'] as const;
export type CategoryColorKey = (typeof categoryColorKeys)[number];

/** A pack's color name as a key. A name this version does not know reads as the plain one. */
export const categoryKeyOf = (name: string | null): CategoryColorKey =>
  categoryColorKeys.find((key) => key === name) ?? 'cocoa';

export interface CategoryColor {
  /** Vivid fill: cards, constellation tint. */
  fill: string;
  soft: string;
  /** Readable text on `soft`. */
  text: string;
  /** Icon tiles and the group screen, under `onTile`; the pale end of a blob gradient in Palabras. */
  tile: string;
}

export const lightCategoryColors: Record<CategoryColorKey, CategoryColor> = {
  coral: { fill: '#F2603F', soft: '#FDE9E3', text: '#A8321A', tile: '#F79A80' },
  amber: { fill: '#F5A524', soft: '#FEF2DC', text: '#8A5300', tile: '#F8CB72' },
  lime: { fill: '#7CB342', soft: '#EEF6E3', text: '#3F6B12', tile: '#B4D88A' },
  teal: { fill: '#14B8A6', soft: '#DDF6F2', text: '#0B6E63', tile: '#7FD9CC' },
  sky: { fill: '#3B9BF5', soft: '#E2F0FE', text: '#1A5FA8', tile: '#9CCBF9' },
  violet: { fill: '#8B5CF6', soft: '#EFE8FE', text: '#5B2DC2', tile: '#C7B6FB' },
  magenta: { fill: '#E0459B', soft: '#FCE6F2', text: '#A11F69', tile: '#F2A6CC' },
  cocoa: { fill: '#A0785A', soft: '#F3ECE6', text: '#6B4A31', tile: '#CDB39E' },
};

export const darkCategoryColors: Record<CategoryColorKey, CategoryColor> = {
  coral: { fill: '#FF7A5C', soft: '#3A1A12', text: '#FFB09C', tile: '#FF8A6E' },
  amber: { fill: '#FFB547', soft: '#3A2A0C', text: '#FFD08A', tile: '#FFC266' },
  lime: { fill: '#9CCC65', soft: '#1F2E10', text: '#C5E3A0', tile: '#AED684' },
  teal: { fill: '#2DD4BF', soft: '#0D2F2B', text: '#99EBDD', tile: '#5EE0CB' },
  sky: { fill: '#5AAEFF', soft: '#0F2440', text: '#A8D2FF', tile: '#7DBEFF' },
  violet: { fill: '#A584FF', soft: '#251A47', text: '#CDBBFF', tile: '#B39BFF' },
  magenta: { fill: '#F06BB4', soft: '#3D1029', text: '#F9B3DA', tile: '#F48CC4' },
  cocoa: { fill: '#C29B7C', soft: '#2E2219', text: '#E2C8B3', tile: '#C9A78B' },
};

export type ContrastKind = 'text' | 'largeText' | 'nonText';

/** Minimum contrast ratio per kind (design/DESIGN.md §2, 🔒). */
export const contrastMinimum: Record<ContrastKind, number> = { text: 4.5, largeText: 3, nonText: 3 };

export interface ContrastPair {
  /** Human-readable name, shown when the test fails. */
  name: string;
  kind: ContrastKind;
  foreground: (palette: Palette, category: Record<CategoryColorKey, CategoryColor>) => string;
  background: (palette: Palette, category: Record<CategoryColorKey, CategoryColor>) => string;
}

const pair = (
  name: string,
  kind: ContrastKind,
  foreground: ContrastPair['foreground'],
  background: ContrastPair['background'],
): ContrastPair => ({ name, kind, foreground, background });

const textOn = (foreground: keyof Palette, background: keyof Palette, kind: ContrastKind = 'text') =>
  pair(
    `${foreground} on ${background}`,
    kind,
    (p) => p[foreground],
    (p) => p[background],
  );

/**
 * Every foreground/background combination the design uses. The theme test checks each one in both color schemes.
 * Add the pair here when a component starts using a new combination.
 */
export const contrastPairs: readonly ContrastPair[] = [
  // Body text and captions on the screen and on cards, wells and selected states.
  textOn('text', 'background'),
  textOn('text', 'surface'),
  textOn('text', 'surfaceRaised'),
  textOn('text', 'surfaceSunken'),
  textOn('text', 'primarySoft'),
  textOn('textMuted', 'background'),
  textOn('textMuted', 'surface'),
  textOn('textMuted', 'surfaceRaised'),
  textOn('textMuted', 'surfaceSunken'),
  textOn('textMuted', 'primarySoft'),
  // Actions.
  textOn('onPrimary', 'primary'),
  textOn('onPrimary', 'primaryPressed'),
  textOn('primaryText', 'background'),
  textOn('primaryText', 'surface'),
  textOn('primaryText', 'surfaceRaised'),
  textOn('primaryText', 'primarySoft'),
  textOn('primary', 'background', 'nonText'),
  textOn('primary', 'surface', 'nonText'),
  textOn('primary', 'surfaceRaised', 'nonText'),
  textOn('primary', 'surfaceSunken', 'nonText'),
  textOn('primary', 'primarySoft', 'nonText'),
  // Words and icons on a group tile.
  ...categoryColorKeys.map((key) =>
    pair(`onTile on ${key} tile`, 'text', (p) => p.onTile, (_, category) => category[key].tile),
  ),
  // Learning state: the "Familiar" and "Dominada" labels, and each state's star on the night sky.
  textOn('starText', 'background'),
  textOn('starText', 'surface'),
  textOn('familiarText', 'background'),
  textOn('familiarText', 'surface'),
  textOn('familiarText', 'surfaceRaised'),
  textOn('starNew', 'sky', 'nonText'),
  textOn('starLearning', 'sky', 'nonText'),
  textOn('starFamiliar', 'sky', 'nonText'),
  textOn('star', 'sky', 'nonText'),
  textOn('starText', 'hintSoft'),
  textOn('onTile', 'star', 'nonText'),
  // Misiones: the check on a completed quest's green seal.
  textOn('surface', 'correct', 'nonText'),
  // Text on the night sky.
  textOn('starlight', 'sky'),
  // The gold key chip on Home (design/DESIGN.md §9): its key and count on the star fill.
  textOn('sky', 'star'),
  // The session results' stat cards: the card's name on its colored band, and its number on the card.
  pair(
    'night correct on surface',
    'text',
    () => darkPalette.correct,
    () => darkPalette.surface,
  ),
  ...(['correct', 'primaryText', 'familiarText', 'starText'] as const).map((key) =>
    pair(
      `night sky on ${key}`,
      'text',
      () => darkPalette.sky,
      () => darkPalette[key],
    ),
  ),
  // Answer feedback: text and icons on their soft background, and icons and borders on cards.
  textOn('correct', 'correctSoft'),
  textOn('wrong', 'wrongSoft'),
  // The `danger` button: its label on the card and the screen, and its outline against them.
  textOn('wrong', 'background'),
  textOn('wrong', 'surface'),
  textOn('wrong', 'background', 'nonText'),
  textOn('hint', 'hintSoft'),
  textOn('correct', 'surface', 'nonText'),
  textOn('wrong', 'surface', 'nonText'),
  textOn('hint', 'surface', 'nonText'),
  textOn('text', 'correctSoft'),
  textOn('text', 'wrongSoft'),
  textOn('text', 'hintSoft'),
  // Night screens (design/DESIGN.md §2): always the dark palette on its sky, whatever the theme.
  ...(['text', 'textMuted', 'primaryText', 'starText'] as const).map((key) =>
    pair(
      `night ${key} on sky`,
      'text',
      () => darkPalette[key],
      () => darkPalette.sky,
    ),
  ),
  // Home's horizon: night words down to where the band's content ends, in either theme.
  ...(['light', 'dark'] as const).flatMap((scheme) =>
    (['text', 'textMuted'] as const).map((key) =>
      pair(
        `night ${key} on the ${scheme} horizon`,
        'text',
        () => darkPalette[key],
        () => horizon[scheme].colors[1],
      ),
    ),
  ),
  // Category colors: readable text on the soft fill and the vivid fill against the night sky (constellation tint).
  ...categoryColorKeys.flatMap((key) => [
    pair(
      `category ${key} text on soft`,
      'text',
      (_, c) => c[key].text,
      (_, c) => c[key].soft,
    ),
    pair(
      `category ${key} fill on sky`,
      'nonText',
      (_, c) => c[key].fill,
      (p) => p.sky,
    ),
  ]),
];

/**
 * The same color at 0% opacity. Use it, not `'transparent'`, as the resting value of a color that fades in: CSS
 * transitions interpolate channels, and `transparent` is black at 0%, so the fade passes through a gray in light mode.
 */
export const invisible = (color: string): string => `${color}00`;

/** The same color at 12% opacity: a faint inner line on a filled surface. */
export const faint = (color: string): string => `${color}1F`;

/** The sky and panels of a group's word list (§9, Lars's video of 15 December 2026): plum, with cream and lilac on it. */
export const palabrasSky = {
  sky: '#31194F',
  star: '#FFEEDC',
  // What melts a scrolling list into the sky at its top and bottom edges.
  fadeTop: 'linear-gradient(to bottom, #31194F, rgba(49, 25, 79, 0))',
  fadeBottom: 'linear-gradient(to bottom, rgba(49, 25, 79, 0), #31194F)',
  panel: '#44295D',
  border: '#E09CF5',
  cream: '#FFEEDC',
  lilac: '#DC9BF7',
  lilacPressed: '#CB87EC',
  plum: '#31194F',
  muted: '#E6BBFA',
  due: '#EDCEFF',
} as const;

const toneRight = (tone: string) => `linear-gradient(to right, #44295D 0%, #44295D 56%, ${tone} 94%)`;
/** A word card's right end by state: the gradient over the panel and the color of its label. A new word is a plain panel. */
export const palabrasState = {
  new: { gradient: null, label: '#E6BBFA' },
  learning: { gradient: toneRight('#704332'), label: '#FFBE52' },
  familiar: { gradient: toneRight('#154952'), label: '#87F5EB' },
  mastered: { gradient: toneRight('#6B5420'), label: '#FFD76A' },
  toCheck: { gradient: toneRight('#6A2D55'), label: '#FF9FC0' },
} as const;

/** From the sky above the racetrack into the racetrack's top row. */
export const raceSeam = `linear-gradient(to bottom, ${nightScene.contrarrelojSky}, ${nightScene.contrarrelojSky}00)`;
