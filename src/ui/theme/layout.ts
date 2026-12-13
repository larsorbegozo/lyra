// Space, shape, size and elevation tokens from design/DESIGN.md §4.
import type { ViewStyle } from 'react-native';

import type { Palette } from './colors';

/** Spacing scale in dp: s0 … s10. Nothing uses a value outside it. */
export const space = { s0: 0, s1: 4, s2: 8, s3: 12, s4: 16, s5: 20, s6: 24, s7: 32, s8: 40, s9: 48, s10: 64 } as const;

/** Side gutter of a screen. */
export const screenGutter = space.s5;

export const radius = { sm: 8, md: 12, lg: 16, tile: 22, xl: 24, pill: 999 } as const;

export const size = {
  /** 🔒 Minimum touch target in both directions. */
  touchMin: 48,
  buttonHeight: 56,
  /** The buttons that close a screen, such as the results' two. */
  buttonHeightLarge: 64,
  buttonHeightCompact: 48,
  answerTileMinHeight: 64,
  /** A game's answer tile in its pixel look, and the room kept under the tiles for the feedback sheet, above the
   * bottom inset (§14). */
  gameTileHeight: 80,
  /** Ordena la frase's empty answer line, with the room under its tiles: one row of tiles, so placing the first moves nothing. */
  gameLineHeight: 70,
  feedbackRoom: 168,
  listRowMin: 56,
  /** Home's Aprender card. */
  learnCardMinHeight: 100,
  progressBarHeight: 8,
  /** Misiones: the quest of the day's bar, its icon tile and gold border, and a completed quest's seal. */
  progressBarTall: 12,
  questTile: 52,
  questBorder: 2,
  questSeal: 28,
  /** One of the three short pills on Lyra's card, one per quest of the day. */
  lyraPillWidth: 22,
  lyraPillHeight: 6,
  /** An achievement's medal on Misiones and on its own screen, and the ring of one not yet earned. */
  medalDisc: 64,
  medalDiscLarge: 72,
  medalRing: 5,
  /** A mark on the corner of another icon: the lock of a "Pronto" tab. */
  iconBadge: 12,
  iconXs: 16,
  iconSm: 20,
  iconMd: 24,
  iconLg: 32,
  /** A group's icon: on a card of Palabras, the keys screen and a part's header. */
  groupIcon: 48,
  /** The column the path's line runs down, and the square its star is drawn in. */
  pathRail: 28,
  /** How far the middle of the band's bottom edge dips below its sides, on Palabras. */
  bandCurve: 20,
  /** A language's flag on Inicio's language switch, and in a row of the language menu (design/DESIGN.md §14). */
  flagLg: 40,
  /** The avatar on Inicio's profile button, in the editing sheet's grid, and at the top of Perfil (design/DESIGN.md §14 Profile). */
  avatarSm: 36,
  avatarGrid: 52,
  avatarLg: 96,
  /** A tile on the keys screen: tall enough for a two-line group name, so every tile is the same size. */
  keyTileMin: 176,
  /** The button a listening game is built around. */
  audioHero: 96,
  /** The games' big audio button, smaller so a typing game still fits over the keyboard. */
  gameAudioHero: 76,
  /** The three sizes the mascot is shown at (design/DESIGN.md §10): chips, empty states, onboarding and results. */
  mascotSm: 48,
  mascotMd: 96,
  mascotLg: 200,
  /** Lyra on Inicio's ledge: her art with the lantern fills about two thirds of the slot. */
  mascotHero: 160,
  /**
   * The welcome screen (design/DESIGN.md §14 Onboarding): the three shapes of its sky (a big violet one cut by the corner,
   * a gold moon and a lavender planet cut by the edge), the height of the block Lyra peeks from and how far down the
   * hill that hides her body starts in it.
   */
  welcomeBigShape: 280,
  welcomeMoon: 80,
  welcomePlanet: 168,
  welcomePeek: 232,
  welcomeHillTop: 150,
  /** One of the ten bars of Palabras' band. */
  bandBarWidth: 5,
  bandBarHeight: 22,
  /** The square Lyra's glow fills at the top of Home; her head takes a little over three fifths of it (162dp). */
  mascotHome: 260,
  /** How far the glow reaches over what is above and below it on Home: it is see-through at its edges, so it costs no room. */
  mascotHomeOverlap: 30,
} as const;

/** From this system font scale on, what sits side by side (tiles, cards, answers) stacks, so no word is split. */
export const stackedFontScale = 1.3;

/** Scale of a pressed element (the press-down). */
export const pressedScale = 0.97;

export type ElevationLevel = 0 | 1 | 2;

/**
 * The style of an elevation level for a palette. Light mode uses a soft shadow of the `text` color; dark mode has no
 * shadow and separates surfaces by tone and a 1dp border. Shadow blur is converted to React Native's radius (half).
 */
export function elevationStyle(level: ElevationLevel, scheme: 'light' | 'dark', palette: Palette): ViewStyle {
  if (level === 0) return {};
  if (scheme === 'dark') {
    return {
      backgroundColor: level === 2 ? palette.surfaceRaised : palette.surface,
      borderWidth: 1,
      borderColor: palette.border,
    };
  }
  return level === 1
    ? { shadowColor: palette.text, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 }
    : { shadowColor: palette.text, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 6 };
}
