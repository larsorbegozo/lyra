import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { size, space } from './theme';

/** Where the floating tab bar sits (design/DESIGN.md §13): this far from the sides and above the system inset. */
export const TAB_BAR_SIDE = space.s4;
export const TAB_BAR_GAP = space.s3;
/** How far the middle tab's circle stands above the pill. */
export const TAB_BAR_RAISE = space.s5;

/** The bottom padding a tab screen's content needs, so its last row can scroll clear of the floating bar and
 * the raised circle. */
export function useTabBarClearance(): number {
  const insets = useSafeAreaInsets();
  return insets.bottom + TAB_BAR_GAP + size.tabBarHeight + TAB_BAR_RAISE + space.s3;
}
