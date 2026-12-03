import { createContext } from 'react';
import type { SharedValue } from 'react-native-reanimated';

/**
 * How far a sheet that is closing has gone, from 0 to 1. The route showing the sheet provides it (`ScreenExit`) and
 * `BottomSheet` moves with it; outside such a route there is none.
 */
export const SheetExitContext = createContext<SharedValue<number> | null>(null);
