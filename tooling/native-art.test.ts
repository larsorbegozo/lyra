// app.json cannot read theme tokens, so this keeps its native colors on the night sky's (design/DESIGN.md §5, §14).
import { darkPalette, lightPalette } from '@/ui/theme/colors';

import appConfig from '../app.json';

it('shows the night sky behind the splash in both of the phone’s modes', () => {
  const splash = appConfig.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen');
  expect(splash?.[1]).toMatchObject({
    backgroundColor: lightPalette.sky,
    dark: { backgroundColor: darkPalette.sky },
  });
});

it('puts the night sky behind the Android icon', () => {
  expect(appConfig.expo.android.adaptiveIcon.backgroundColor).toBe(lightPalette.sky);
});
