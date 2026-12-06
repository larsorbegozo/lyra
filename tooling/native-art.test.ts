// app.json cannot read theme tokens, so this keeps its native colors on the night sky's and the icon's (design/DESIGN.md §5, §14).
import { darkPalette, lightPalette } from '@/ui/theme/colors';

import appConfig from '../app.json';

it('shows the night sky behind the splash in both of the phone’s modes', () => {
  const splash = appConfig.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen');
  expect(splash?.[1]).toMatchObject({
    backgroundColor: lightPalette.sky,
    dark: { backgroundColor: darkPalette.sky },
  });
});

// The icon is Lars's drawing of Lyra's head on this violet (6 December 2026); app.json repeats it because it cannot read tokens.
const ICON_VIOLET = '#6F5CFF';

it('puts the icon’s violet behind the Android icon', () => {
  expect(appConfig.expo.android.adaptiveIcon.backgroundColor).toBe(ICON_VIOLET);
});
