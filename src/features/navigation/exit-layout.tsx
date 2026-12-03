import type { ReactElement } from 'react';

import { ScreenExit, SheetExit } from './screen-exit';

/** The routes that show a sheet over the screen below rather than a screen of their own. */
const SHEETS = new Set(['languages', 'edit-profile']);

/** The root stack's `screenLayout`: every screen but the tabs, which have nothing under them, leaves with a motion. */
export function exitLayout({ route, children }: { route: { name: string }; children: ReactElement }): ReactElement {
  if (route.name === '(tabs)') return children;
  const Exit = SHEETS.has(route.name) ? SheetExit : ScreenExit;
  return <Exit>{children}</Exit>;
}
