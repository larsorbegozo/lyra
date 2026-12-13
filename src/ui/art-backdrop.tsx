import { Image, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

interface ArtBackdropProps {
  source: number;
  /** The box the art fills. */
  style?: StyleProp<ViewStyle>;
  /** Layout of the content. Padding goes here: inside the box it would shrink the art too. */
  contentStyle?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/** A piece of pixel art stretched behind its content (React Native's `ImageBackground` is deprecated). */
export function ArtBackdrop({ source, style, contentStyle, children }: ArtBackdropProps) {
  return (
    <View style={style}>
      <Image source={source} resizeMode="stretch" style={[StyleSheet.absoluteFill, styles.art]} />
      <View style={[styles.content, contentStyle]}>{children}</View>
    </View>
  );
}

// An absolutely filled image keeps its own size unless told otherwise.
const styles = StyleSheet.create({
  art: { width: '100%', height: '100%' },
  content: { flexGrow: 1 },
});
