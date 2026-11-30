import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { KeyboardAvoidingView, KeyboardProvider } from 'react-native-keyboard-controller';

/**
 * A screen the keyboard of a typing game takes room from, instead of covering it. It follows the keyboard frame by
 * frame, so what sits at the bottom (the feedback sheet) moves with it. The provider is here and not at the root, so
 * only these screens change how the window answers the keyboard.
 */
export function KeyboardScreen({ style, children }: { style: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <KeyboardProvider>
      <KeyboardAvoidingView behavior="padding" style={style}>
        {children}
      </KeyboardAvoidingView>
    </KeyboardProvider>
  );
}
