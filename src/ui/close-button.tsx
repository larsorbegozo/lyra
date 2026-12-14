import { Image, StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import close from '../../assets/profile/close.png';

import { PressDown } from './press-down';
import { useTheme } from './theme';

/** The close art at 1x. */
const CLOSE = 36;

interface CloseButtonProps {
  /** 🔒 What a screen reader calls it. */
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

/** The pixel X on a 48dp target. */
export function CloseButton({ label, onPress, style }: CloseButtonProps) {
  const { size } = useTheme();
  return (
    <PressDown
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={style}
      surfaceStyle={() => [styles.center, { width: size.touchMin, height: size.touchMin }]}
    >
      <Image source={close} style={{ width: CLOSE, height: CLOSE }} />
    </PressDown>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
