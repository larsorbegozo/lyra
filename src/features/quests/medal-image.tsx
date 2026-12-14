import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

/** A still with its looping overlay on it while `animate`; the overlay is transparent but for its glints. */
export function MedalImage({ still, motion, animate, style }: { still: number; motion: number; animate: boolean; style: StyleProp<ViewStyle> }) {
  return (
    <View style={style} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={still} style={StyleSheet.absoluteFill} contentFit="contain" />
      {animate && <Image source={motion} style={StyleSheet.absoluteFill} contentFit="contain" />}
    </View>
  );
}
