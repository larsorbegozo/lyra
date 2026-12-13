// The pixel art of Inicio (design/DESIGN.md §14, Pixel-art Inicio). Sizes are each piece's size at 1× on the pack's grid;
// positions are in assets/home/layout/screen.json.
import constellation from '../../assets/home/hero/constellation.png';
import constellationLight from '../../assets/home/effects/constellation-light.png';
import mapStars from '../../assets/home/map/stars.png';
import valley from '../../assets/home/map/valley.png';
import navBar from '../../assets/home/navigation/bar.png';
import navSelected from '../../assets/home/navigation/selected.png';
import navHome from '../../assets/home/navigation/home.png';
import navWords from '../../assets/home/navigation/words.png';
import navMissions from '../../assets/home/navigation/missions.png';
import navLeagues from '../../assets/home/navigation/leagues.png';
import navCommunity from '../../assets/home/navigation/community.png';
import book from '../../assets/home/progress/book.png';
import cap from '../../assets/home/progress/cap.png';
import fill from '../../assets/home/progress/fill.png';
import panelBottom from '../../assets/home/progress/panel-bottom.png';
import panelMiddle from '../../assets/home/progress/panel-middle.png';
import panelTop from '../../assets/home/progress/panel-top.png';
import track from '../../assets/home/progress/track.png';
import mountains from '../../assets/home/hero/mountains.png';
import sparkles from '../../assets/home/hero/sparkles.png';
import speech from '../../assets/home/hero/speech.png';
import avatarRim from '../../assets/home/header/avatar-rim.png';
import chevron from '../../assets/home/header/chevron.png';
import settings from '../../assets/home/header/settings.png';
import settingsWell from '../../assets/home/header/settings-well.png';
import streak from '../../assets/home/header/streak.png';
import streakWell from '../../assets/home/header/streak-well.png';
import wordsChevron from '../../assets/words/chevron.png';
import wordsRow from '../../assets/words/row.png';
import tileBlue from '../../assets/words/tile-blue.png';
import tileGreen from '../../assets/words/tile-green.png';
import tileOrange from '../../assets/words/tile-orange.png';
import tilePink from '../../assets/words/tile-pink.png';
import tilePurple from '../../assets/words/tile-purple.png';
import wordsSearch from '../../assets/words/search.png';
import wordsSpeech from '../../assets/words/speech.png';
import wordsTotal from '../../assets/words/total.png';

/** The width of the pack's layout grid: a screen scales every piece by its own width over this. */
export const GRID_WIDTH = 428;

const art = (source: number, width: number, height: number) => ({ source, width, height });

/** A piece of pixel art with its size at 1×. */
export type Art = ReturnType<typeof art>;

/** A piece's size on a screen that draws the grid at `scale`. */
export const artSize = (piece: { width: number; height: number }, scale: number) => ({ width: piece.width * scale, height: piece.height * scale });

export const homeArt = {
  mountains: art(mountains, 428, 196),
  constellationLight: art(constellationLight, 72, 74),
  constellation: art(constellation, 72, 74),
  speech: art(speech, 184, 70),
  /** Palabras' own bubble (assets/words/); the rest of its hero is Inicio's art. */
  wordsSpeech: art(wordsSpeech, 122, 68),
  wordsTotal: art(wordsTotal, 142, 34),
  wordsSearch: art(wordsSearch, 32, 32),
  wordsRow: art(wordsRow, 408, 68),
  wordsChevron: art(wordsChevron, 12, 16),
  /** The tiles behind the topics' icons, in the order the rows take them. */
  wordsTiles: [tilePurple, tilePink, tileOrange, tileGreen, tileBlue].map((tile) => art(tile, 52, 50)),
  sparkles: art(sparkles, 16, 15),
  avatarRim: art(avatarRim, 54, 54),
  chevron: art(chevron, 14, 8),
  settings: art(settings, 32, 32),
  settingsWell: art(settingsWell, 36, 36),
  streak: art(streak, 32, 32),
  streakWell: art(streakWell, 64, 29),
  valley: art(valley, 414, 366),
  mapStars: art(mapStars, 414, 366),
  navBar: art(navBar, 414, 68),
  navSelected: art(navSelected, 76, 56),
  navHome: art(navHome, 32, 32),
  navWords: art(navWords, 32, 32),
  navMissions: art(navMissions, 32, 32),
  navLeagues: art(navLeagues, 32, 32),
  navCommunity: art(navCommunity, 32, 32),
  book: art(book, 36, 36),
  track: art(track, 126, 12),
  fill: art(fill, 122, 10),
  cap: art(cap, 9, 10),
  panelTop: art(panelTop, 414, 54),
  panelMiddle: art(panelMiddle, 414, 1),
  panelBottom: art(panelBottom, 414, 22),
};
