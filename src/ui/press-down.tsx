import { Pressable } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { duration, pressedScale } from './theme';

interface PressDownProps extends Omit<PressableProps, 'style' | 'children'> {
  /** The style of the visible surface, which can change while pressed (color, elevation). */
  surfaceStyle: (pressed: boolean) => StyleProp<ViewStyle>;
  /** Outer style of the touch area: margins, flex, alignment. */
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * The shared press-down (design/DESIGN.md §4): the surface scales to 0.97 while pressed. Color, scale and border changes
 * run as Reanimated CSS transitions on the UI thread, so no React state changes per frame.
 */
export function PressDown({ surfaceStyle, style, children, disabled, ...rest }: PressDownProps) {
  return (
    <Pressable {...rest} disabled={disabled} style={style}>
      {({ pressed }) => (
        <Animated.View
          style={[
            surfaceStyle(pressed),
            {
              transform: [{ scale: pressed && !disabled ? pressedScale : 1 }],
              transitionProperty: ['transform', 'backgroundColor', 'borderColor'],
              transitionDuration: duration.instant,
            },
          ]}
        >
          {children}
        </Animated.View>
      )}
    </Pressable>
  );
}
