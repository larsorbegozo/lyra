import { useCallback } from 'react';

import type { SqlDatabase } from '@/data/sql-database';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';

import { loadLanguageSky } from './load-language-sky';
import type { LanguageSky } from './language-sky';

/** The language sky, read again each time the screen comes into focus so a part just finished shows at once. */
export function useLanguageSky(db: SqlDatabase): Loaded<LanguageSky | null> {
  const load = useCallback(() => loadLanguageSky(db), [db]);
  return useFocusLoad(load, 'The language sky');
}
