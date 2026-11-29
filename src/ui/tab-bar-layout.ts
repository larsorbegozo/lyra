import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { size, space } from './theme';

/** Where the floating tab bar sits (design/DESIGN.md §13): this far from the sides and above the system inset. */
export const TAB_BAR_SIDE = space.s4;
export const TAB_BAR_GAP = space.s3;

/** The bottom padding a tab screen's content needs, so its last row can scroll clear of the floating bar. */
export function useTabBarClearance(): number {
  const insets = useSafeAreaInsets();
  return insets.bottom + TAB_BAR_GAP + size.tabBarHeight + space.s3;
}
