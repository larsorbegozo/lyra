import answers100 from '../../../assets/achievements/answers-100-bronze.png';
import answers1000 from '../../../assets/achievements/answers-1000-silver.png';
import answers5000 from '../../../assets/achievements/answers-5000-gold.png';
import answers10000 from '../../../assets/achievements/answers-10000-diamond.png';
import answersLocked from '../../../assets/achievements/answers-locked.png';
import sessions50 from '../../../assets/achievements/sessions-50-bronze.png';
import sessions100 from '../../../assets/achievements/sessions-100-silver.png';
import sessions250 from '../../../assets/achievements/sessions-250-gold.png';
import sessions500 from '../../../assets/achievements/sessions-500-diamond.png';
import sessionsLocked from '../../../assets/achievements/sessions-locked.png';
import shine0 from '../../../assets/achievements/shine-0.webp';
import shine1 from '../../../assets/achievements/shine-1.webp';
import shine2 from '../../../assets/achievements/shine-2.webp';
import shineLocked from '../../../assets/achievements/shine-locked.webp';
import skyMotion from '../../../assets/achievements/sky-motion.webp';
import sky from '../../../assets/achievements/sky.png';
import streak7 from '../../../assets/achievements/streak-7-bronze.png';
import streak30 from '../../../assets/achievements/streak-30-silver.png';
import streak100 from '../../../assets/achievements/streak-100-gold.png';
import streak365 from '../../../assets/achievements/streak-365-diamond.png';
import streakLocked from '../../../assets/achievements/streak-locked.png';
import trophyMotion from '../../../assets/achievements/trophy-motion.webp';
import trophy from '../../../assets/achievements/trophy.png';
import words50 from '../../../assets/achievements/words-50-bronze.png';
import words100 from '../../../assets/achievements/words-100-silver.png';
import words250 from '../../../assets/achievements/words-250-gold.png';
import words500 from '../../../assets/achievements/words-500-diamond.png';
import wordsLocked from '../../../assets/achievements/words-locked.png';
import zone1 from '../../../assets/achievements/zone-1-bronze.png';
import zone2 from '../../../assets/achievements/zone-2-silver.png';
import zone3 from '../../../assets/achievements/zone-3-gold.png';
import zonesLocked from '../../../assets/achievements/zones-locked.png';

import type { Family } from './medals';

/** Each family's art: its levels, lowest first, and the medal of none. */
export const MEDAL_ART: Record<Family, { levels: readonly number[]; locked: number }> = {
  sessions: { levels: [sessions50, sessions100, sessions250, sessions500], locked: sessionsLocked },
  streak: { levels: [streak7, streak30, streak100, streak365], locked: streakLocked },
  words: { levels: [words50, words100, words250, words500], locked: wordsLocked },
  answers: { levels: [answers100, answers1000, answers5000, answers10000], locked: answersLocked },
  zones: { levels: [zone1, zone2, zone3], locked: zonesLocked },
};

/** The looping glints over the earned medals, one per column so they do not blink together. */
export const SHINES = [shine0, shine1, shine2];
export { shineLocked, sky, skyMotion, trophy, trophyMotion };
