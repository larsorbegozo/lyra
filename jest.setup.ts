// Test setup shared by every suite (package.json "jest.setupFilesAfterEnv").

// Reanimated 4 runs animations on the JS thread in Jest and adds its matchers (toHaveAnimatedStyle).
require('react-native-reanimated').setUpTests();

// Skia draws with native code (CanvasKit in Jest needs a wasm test environment). Component tests check structure and
// accessibility, not pixels, so the drawing primitives Lyra uses render as plain views or nothing.
jest.mock('@shopify/react-native-skia', () => {
  const { View } = require('react-native');
  const Passthrough = ({ children }: { children?: unknown }) => children ?? null;
  return { Canvas: View, Group: Passthrough, Path: () => null, Circle: () => null, BlurMask: () => null };
});
