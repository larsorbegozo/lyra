import { Appearance } from 'react-native';

import type { ColorScheme } from './colors';

/**
 * Makes the whole app light or dark, or hands it back to the phone (`system`). It overrides the app's color scheme
 * itself, not only our theme, so `useColorScheme`, the keyboard and system dialogs follow too. Night screens force dark
 * on their own and are not affected.
 */
export function applyThemeChoice(choice: ColorScheme | 'system'): void {
  Appearance.setColorScheme(choice === 'system' ? 'unspecified' : choice);
}
