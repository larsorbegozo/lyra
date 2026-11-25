import { useCallback } from 'react';

import type { SqlDatabase } from '@/data/sql-database';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';

import { loadSky } from './load-sky';
import type { Sky } from './sky';

/** The whole sky, read again each time a screen comes into focus so a finished session shows at once. */
export function useSky(db: SqlDatabase): Loaded<Sky> {
  const load = useCallback(() => loadSky(db), [db]);
  return useFocusLoad(load, 'The sky');
}
