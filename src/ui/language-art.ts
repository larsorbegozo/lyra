// The pixel art of the language menu (design/DESIGN.md §14, Language menu). Sizes are each piece's size at 1× on the
// pack's grid, a panel 420 wide.
import active from '../../assets/languages/active.png';
import br from '../../assets/languages/br.png';
import de from '../../assets/languages/de.png';
import es from '../../assets/languages/es.png';
import fr from '../../assets/languages/fr.png';
import globe from '../../assets/languages/globe.png';
import it from '../../assets/languages/it.png';
import lock from '../../assets/languages/lock.png';
import mountains from '../../assets/languages/mountains.png';
import panel from '../../assets/languages/panel.png';
import selected from '../../assets/languages/selected.png';
import spark from '../../assets/languages/spark.png';
import star from '../../assets/languages/star.png';
import us from '../../assets/languages/us.png';

export const LANGUAGE_GRID_WIDTH = 420;

export const flagArt = { br, de, es, fr, it, us } as const;

export const languageArt = { active, globe, lock, mountains, panel, selected, spark, star } as const;
