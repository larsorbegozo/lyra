import { parsePack } from '@/core/packs';
import type { Pack } from '@/core/packs';

import enEs from '../../content/packs/en-es/pack.json';

/**
 * The packs that ship inside the app, so the very first session works offline (docs/ARCHITECTURE.md, Data). Metro needs
 * a static import for each one, so a new bundled pack is one more line here. Each is validated once, at startup.
 */
export const BUNDLED_PACKS: readonly Pack[] = [parsePack(enEs)];
