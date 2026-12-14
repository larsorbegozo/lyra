// The pixel tiles of Perfil's rows (design/DESIGN.md §14, Pixel-art Perfil). Each is a 40dp piece at 1×. The flame, the
// book and the chevron are Inicio's and Palabras' (`home-art.ts`).
import gear from '../../assets/home/header/settings.png';
import book from '../../assets/home/progress/book.png';
import account from '../../assets/profile/account.png';
import books from '../../assets/profile/books-large.png';
import check from '../../assets/profile/check-large.png';
import cloud from '../../assets/profile/cloud-large.png';
import credits from '../../assets/profile/credits.png';
import expand from '../../assets/profile/expand.png';
import external from '../../assets/profile/external.png';
import goal from '../../assets/profile/goal.png';
import lantern from '../../assets/profile/lantern-large.png';
import lanternLight from '../../assets/profile/lantern-light-large.png';
import level from '../../assets/profile/level.png';
import listening from '../../assets/profile/listening.png';
import moon from '../../assets/profile/moon-large.png';
import newWordAudio from '../../assets/profile/new-word-audio.png';
import reminder from '../../assets/profile/reminder.png';
import sounds from '../../assets/profile/sounds.png';
import sky0 from '../../assets/profile/sky0-large.png';
import sky1 from '../../assets/profile/sky1-large.png';
import sky2 from '../../assets/profile/sky2-large.png';
import sparkles from '../../assets/profile/sparkles-large.png';
import statistics from '../../assets/profile/statistics.png';
import streak from '../../assets/profile/streak-large.png';
import streakMoving from '../../assets/profile/streak-motion.webp';
import target from '../../assets/profile/target.png';
import valley from '../../assets/profile/valley-large.png';
import vibration from '../../assets/profile/vibration.png';

export const PROFILE_TILE = 40;

export const profileArt = { account, credits, goal, level, listening, newWordAudio, reminder, sounds, statistics, vibration };

/** The bigger pieces of Estadísticas, each at the size it is drawn in dp. The large ones are pre-scaled to stay crisp. */
export const statsArt = {
  streak: { source: streak, moving: streakMoving, width: 81, height: 81 },
  sparkles: { source: sparkles, width: 29, height: 27 },
  books: { source: books, width: 48, height: 43 },
  target: { source: target, width: 36, height: 36 },
};

/** The pieces of Cuenta. The clouds take their size from the screen. */
export const accountArt = { cloud, sparkles: statsArt.sparkles, check: { source: check, width: 28, height: 28 } };

/** The landscape and the step pictures of the level test's introduction. */
export const levelArt = { valley, moon, books, path: level, check };

/** The pictures of Créditos. The gear and the book are Inicio's. */
export const creditsArt = { lantern, lanternLight, book, settings: gear, expand, external };

/** The sky's stars, split into the three layers that twinkle. */
export const skyArt = [sky0, sky1, sky2] as const;
