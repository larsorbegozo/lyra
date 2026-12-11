import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { size, space } from './theme';

/** The tab header's own height under the status bar: its tallest control and the room above and below it. */
export const TAB_HEADER_ROW = size.touchMin + space.s2 * 2;

/**
 * Where a tab screen's content starts (design/REDESIGN-2026-12.md): the header floats over the screens, so each one
 * pads its top by the status bar and the header.
 */
export function useTabHeaderHeight(): number {
  const insets = useSafeAreaInsets();
  return insets.top + TAB_HEADER_ROW;
}
