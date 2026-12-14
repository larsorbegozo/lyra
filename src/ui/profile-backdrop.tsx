import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DriftingClouds, TwinklingStars } from './ambient-art';
import { accountArt } from './profile-art';
import { space } from './theme';

/** A lap of the far clouds, slower than the ones of Cuenta's header. */
const LAP_MS = 48000;

/**
 * The living sky behind Perfil's screens (design/DESIGN.md §14): stars that twinkle and, unless the screen has its own,
 * two clouds that cross it. Decoration, so screen readers skip it.
 */
export function ProfileBackdrop({ clouds }: { clouds: boolean }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[StyleSheet.absoluteFill, styles.backdrop]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* Two tiles reach the foot of a tall phone. */}
      <TwinklingStars width={width} tiles={2} />
      {clouds && (
        <DriftingClouds
          source={accountArt.cloud}
          width={width}
          ms={LAP_MS}
          clouds={[
            // Inside the title bar: lower down the fade under the bar would cut it in two.
            { size: 0.24, at: 0.04, top: insets.top + space.s2 },
            { size: 0.22, at: 0.66, top: height * 0.62 },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { overflow: 'hidden' },
});
