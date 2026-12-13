import { useTranslation } from 'react-i18next';

import { homeArt } from '@/ui/home-art';
import { NightHero } from '@/ui/night-hero';
import { nightScene } from '@/ui/theme';

/** Where Lyra stands with her lantern: the middle of the art and its ground on the grid. */
const LYRA = { center: 68, feet: 203 };
const BUBBLE = { art: homeArt.speech, x: 133, y: 72 };

/** The top of Inicio: Lyra, on her own grass by her lantern. */
export function CaminoHero() {
  const { t } = useTranslation();
  return <NightHero scene="inicio" ground={nightScene.flatSky} pose="happy_lantern" line={t('camino.hero')} lyra={LYRA} bubble={BUBBLE} />;
}
