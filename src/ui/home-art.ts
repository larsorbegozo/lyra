// The pixel art of Inicio (design/DESIGN.md §14, Pixel-art Inicio). Sizes are each piece's size at 1× on the pack's grid;
// positions are in assets/home/layout/screen.json.
import embers from '../../assets/home/hero/embers.png';
import constellation from '../../assets/home/hero/constellation.png';
import constellationLight from '../../assets/home/effects/constellation-light.png';
import grass from '../../assets/home/hero/grass.png';
import lantern from '../../assets/home/hero/lantern.png';
import lanternLight from '../../assets/home/effects/lantern-light.png';
import mountains from '../../assets/home/hero/mountains.png';
import rays from '../../assets/home/effects/rays.png';
import sparkles from '../../assets/home/hero/sparkles.png';
import speech from '../../assets/home/hero/speech.png';
import avatarRim from '../../assets/home/header/avatar-rim.png';
import chevron from '../../assets/home/header/chevron.png';
import settings from '../../assets/home/header/settings.png';
import settingsWell from '../../assets/home/header/settings-well.png';
import streak from '../../assets/home/header/streak.png';
import streakWell from '../../assets/home/header/streak-well.png';

const art = (source: number, width: number, height: number) => ({ source, width, height });

export const homeArt = {
  mountains: art(mountains, 428, 196),
  constellationLight: art(constellationLight, 72, 74),
  constellation: art(constellation, 72, 74),
  grass: art(grass, 172, 30),
  lanternLight: art(lanternLight, 72, 72),
  embers: art(embers, 44, 44),
  lantern: art(lantern, 32, 40),
  rays: art(rays, 24, 28),
  speech: art(speech, 184, 70),
  sparkles: art(sparkles, 16, 15),
  avatarRim: art(avatarRim, 54, 54),
  chevron: art(chevron, 14, 8),
  settings: art(settings, 32, 32),
  settingsWell: art(settingsWell, 36, 36),
  streak: art(streak, 32, 32),
  streakWell: art(streakWell, 64, 29),
};
