// app.json cannot read theme tokens, so this keeps the native splash on the night sky's colors (design/DESIGN.md §14).
import { darkPalette, lightPalette } from '@/ui/theme/colors';

import appConfig from '../app.json';

it('shows the night sky behind the splash in both of the phone’s modes', () => {
  const splash = appConfig.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen');
  expect(splash?.[1]).toMatchObject({
    backgroundColor: lightPalette.sky,
    dark: { backgroundColor: darkPalette.sky },
  });
});
