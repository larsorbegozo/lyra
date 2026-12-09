// app.json cannot read theme tokens, so this keeps its native splash and icon on the icon's violet
// (design/DESIGN.md §5, §14 Start-up).
import { iconViolet } from '@/ui/theme/colors';
import { duration } from '@/ui/theme/motion';

import appConfig from '../app.json';
import intro from '../assets/mascot/Lyra_Splash.json';

const splash = appConfig.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen');

it('shows the icon’s violet behind the splash in both of the phone’s modes', () => {
  expect(splash?.[1]).toMatchObject({ backgroundColor: iconViolet, dark: { backgroundColor: iconViolet } });
});

it('plays the splash intro for as long as it is', () => {
  expect(duration.splashIntro).toBe((intro.op / intro.fr) * 1000);
});

it('puts the icon’s violet behind the Android icon', () => {
  expect(appConfig.expo.android.adaptiveIcon.backgroundColor).toBe(iconViolet);
});
