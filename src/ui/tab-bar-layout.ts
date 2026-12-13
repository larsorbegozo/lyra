import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GRID_WIDTH, homeArt } from './home-art';
import { space } from './theme';

/** How far above the system inset the floating tab bar sits (design/DESIGN.md §13). */
export const TAB_BAR_GAP = space.s3;

/** The bar's pixel frame at the screen's width, scaled like the rest of the pack's grid. */
export function useTabBarSize(): { scale: number; width: number; height: number } {
  const scale = useWindowDimensions().width / GRID_WIDTH;
  return { scale, width: homeArt.navBar.width * scale, height: homeArt.navBar.height * scale };
}

/** The bottom padding a tab screen's content needs, so its last row can scroll clear of the floating bar. */
export function useTabBarClearance(): number {
  const insets = useSafeAreaInsets();
  const { height } = useTabBarSize();
  return insets.bottom + TAB_BAR_GAP + height + space.s3;
}
