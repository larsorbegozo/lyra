// The streak's flame, one look per milestone (design/DESIGN.md §11, StreakFlame). Each is drawn on a 48px grid whose
// middle 32px are the first flame's size, so a bigger one grows past its place without moving anything.
import still0 from '../../assets/streak/flame-000-still.png';
import still1 from '../../assets/streak/flame-001-still.png';
import moving1 from '../../assets/streak/flame-001.webp';
import still7 from '../../assets/streak/flame-007-still.png';
import moving7 from '../../assets/streak/flame-007.webp';
import still30 from '../../assets/streak/flame-030-still.png';
import moving30 from '../../assets/streak/flame-030.webp';
import still100 from '../../assets/streak/flame-100-still.png';
import moving100 from '../../assets/streak/flame-100.webp';
import still365 from '../../assets/streak/flame-365-still.png';
import moving365 from '../../assets/streak/flame-365.webp';

/** From how many days in a row each flame shows, the highest first. The grey one never moves. */
const FLAMES = [
  { from: 365, still: still365, moving: moving365 },
  { from: 100, still: still100, moving: moving100 },
  { from: 30, still: still30, moving: moving30 },
  { from: 7, still: still7, moving: moving7 },
  { from: 1, still: still1, moving: moving1 },
] as const;

const NONE = { from: 0, still: still0, moving: still0 };

export const streakArt = (days: number) => FLAMES.find((flame) => days >= flame.from) ?? NONE;
