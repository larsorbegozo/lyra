// Test setup shared by every suite (package.json "jest.setupFilesAfterEnv").

// Reanimated 4 runs animations on the JS thread in Jest and adds its matchers (toHaveAnimatedStyle).
require('react-native-reanimated').setUpTests();
// Worklets run native code; its mock runs them as plain functions.
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
// Gesture Handler is native; its setup lets suites drive gestures with `fireGestureHandler`.
require('react-native-gesture-handler/jestSetup');

// Skia draws with native code (CanvasKit in Jest needs a wasm test environment). Component tests check structure and
// accessibility, not pixels, so the drawing primitives Lyra uses render as plain views or nothing.
jest.mock('@shopify/react-native-skia', () => {
  const { View } = require('react-native');
  const DECODED = {};
  const Passthrough = ({ children }: { children?: unknown }) => children ?? null;
  return {
    Canvas: View,
    Group: Passthrough,
    Path: () => null,
    Circle: () => null,
    Rect: () => null,
    RadialGradient: () => null,
    LinearGradient: () => null,
    vec: (x: number, y: number) => ({ x, y }),
    RoundedRect: () => null,
    Blur: () => null,
    BlurMask: () => null,
    ColorMatrix: () => null,
    Skottie: () => null,
    Image: () => null,
    // One decoded image for every asset, the same each time, so what waits for art draws.
    useImage: () => DECODED,
    // No animation in Jest: the mascot falls back to its placeholder star.
    Skia: {
      Skottie: { Make: () => null },
      // A path builder that remembers nothing: its calls chain and `detach` gives back an empty path.
      PathBuilder: {
        Make: () => {
          const builder: Record<string, unknown> = {};
          for (const call of ['moveTo', 'lineTo', 'close']) builder[call] = () => builder;
          builder.detach = () => ({});
          return builder;
        },
      },
    },
  };
});

// Notifications are native. By default nothing is permitted, so nothing is scheduled; a suite that tests reminders sets
// what these resolve to.
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(async () => ({ granted: false })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: false })),
  setNotificationChannelAsync: jest.fn(async () => null),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
  AndroidImportance: { DEFAULT: 5 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

// expo-audio is native and loads on import, so any suite that reaches a screen with sounds needs this. A suite that tests
// playback mocks it itself.
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ seekTo: jest.fn(async () => undefined), play: jest.fn() })),
  useAudioPlayer: jest.fn(() => ({ replace: jest.fn(), play: jest.fn() })),
  useAudioPlayerStatus: jest.fn(() => ({ playing: false })),
}));

// The keyboard library is native; its own mock renders its views as plain ones.
jest.mock('react-native-keyboard-controller', () => require('react-native-keyboard-controller/jest'));

// The splash screen is native. Suites check when the app asks for it to be hidden.
jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: jest.fn(async () => true), hide: jest.fn() }));

// expo-video is native: a background scene draws nothing in Jest, and its player does nothing.
jest.mock('expo-video', () => ({
  VideoView: () => null,
  useVideoPlayer: jest.fn(() => ({ play: jest.fn(), pause: jest.fn() })),
}));
