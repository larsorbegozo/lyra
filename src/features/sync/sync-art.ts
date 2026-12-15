// The art of Recuperando tu progreso (design/DESIGN.md §14), Lars's set of 15 December 2026. Built from the sheets in
// tooling/sync-art/ (`swift tooling/sync-art/build.swift`): each moving WebP is scaled up by whole pixels, and its still
// is the rest frame for reduce motion. Sizes are the drawing's, in dp.
import background from '../../../assets/sync/background.png';
import book from '../../../assets/sync/book.webp';
import cloud from '../../../assets/sync/cloud.webp';
import fire from '../../../assets/sync/fire.webp';
import happy from '../../../assets/sync/happy.webp';
import reading from '../../../assets/sync/reading.webp';
import sleepy from '../../../assets/sync/sleepy.webp';
import spinner from '../../../assets/sync/spinner.webp';
import stars from '../../../assets/sync/stars.webp';
import bookStill from '../../../assets/sync/still/book.png';
import cloudStill from '../../../assets/sync/still/cloud.png';
import fireStill from '../../../assets/sync/still/fire.png';
import happyStill from '../../../assets/sync/still/happy.png';
import readingStill from '../../../assets/sync/still/reading.png';
import sleepyStill from '../../../assets/sync/still/sleepy.png';
import spinnerStill from '../../../assets/sync/still/spinner.png';
import starsStill from '../../../assets/sync/still/stars.png';

export const syncArt = {
  /** The whole screen, stretched to it. */
  background,
  /** Twinkling stars over the top of the sky, as wide as the screen. */
  stars: { moving: stars, still: starsStill, heightShare: 192 / 848 },
  /** Lyra, one pose per phase, in a 288 × 224 frame. */
  reading: { moving: reading, still: readingStill },
  happy: { moving: happy, still: happyStill },
  sleepy: { moving: sleepy, still: sleepyStill },
  /** The struck-out cloud over the sleeping Lyra when offline, placed in her frame. */
  cloud: { moving: cloud, still: cloudStill, left: 75, top: -5, width: 80, height: 64 },
  spinner: { moving: spinner, still: spinnerStill },
  book: { moving: book, still: bookStill },
  fire: { moving: fire, still: fireStill },
};

export const HERO_WIDTH = 288;
export const HERO_HEIGHT = 224;
