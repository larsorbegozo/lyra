// app.json cannot read theme tokens, so this keeps its native splash and icon on their theme colors
// (design/DESIGN.md §5, §14 Start-up).
import { iconViolet, splashSky } from '@/ui/theme/colors';

import appConfig from '../app.json';

const splash = appConfig.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen');

it('shows the splash art’s sky behind the native splash in both of the phone’s modes', () => {
  expect(splash?.[1]).toMatchObject({ backgroundColor: splashSky, dark: { backgroundColor: splashSky } });
});

it('puts the icon’s violet behind the Android icon', () => {
  expect(appConfig.expo.android.adaptiveIcon.backgroundColor).toBe(iconViolet);
});
