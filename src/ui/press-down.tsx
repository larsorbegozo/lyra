import { Pressable } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import { duration, ease, pressedScale, pressedScaleLarge } from './theme';

const release = cubicBezier(...ease.release);

interface PressDownProps extends Omit<PressableProps, 'style' | 'children'> {
  /** The style of the visible surface, which can change while pressed (color, elevation). */
  surfaceStyle: (pressed: boolean) => StyleProp<ViewStyle>;
  /** Outer style of the touch area: margins, flex, alignment. */
  style?: StyleProp<ViewStyle>;
  /** A card or full-width row: it scales less when pressed (`pressedScaleLarge`). */
  large?: boolean;
  /** A function gets whether it is pressed, for a part that reacts on its own. */
  children: React.ReactNode | ((pressed: boolean) => React.ReactNode);
}

/**
 * The shared press-down (design/DESIGN.md §4): the surface scales to 0.96 (a card or row to 0.985) while pressed, quickly, and springs back past
 * its size when let go (not with reduce motion). Color, scale and border changes run as Reanimated CSS transitions on
 * the UI thread, so no React state changes per frame.
 */
export function PressDown({ surfaceStyle, style, children, disabled, large = false, ...rest }: PressDownProps) {
  const reduceMotion = useReducedMotion();
  return (
    <Pressable {...rest} disabled={disabled} style={style}>
      {({ pressed }) => {
        // A transition takes the timing of the state it goes to: this is the way back from a press.
        const springsBack = !pressed && !reduceMotion;
        return (
          <Animated.View
            style={[
              surfaceStyle(pressed),
              {
                transform: [{ scale: pressed && !disabled ? (large ? pressedScaleLarge : pressedScale) : 1 }],
                transitionProperty: ['transform', 'backgroundColor', 'borderColor'],
                transitionDuration: [springsBack ? duration.base : duration.instant, duration.instant, duration.instant],
                transitionTimingFunction: [springsBack ? release : 'ease', 'ease', 'ease'],
              },
            ]}
          >
            {typeof children === 'function' ? children(pressed) : children}
          </Animated.View>
        );
      }}
    </Pressable>
  );
}
