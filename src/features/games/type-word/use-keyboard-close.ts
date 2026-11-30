import { useCallback, useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/** The longest to wait for the keyboard to say it has gone, so that what waits for it is never lost. */
export const KEYBOARD_WAIT_MS = 1000;

/**
 * Closes the keyboard and says whether it is still closing. On Android the screen keeps the room it made for the keyboard
 * until `keyboardDidHide`, after the window has already grown: anything put at the bottom meanwhile jumps.
 */
export function useKeyboardClose(): { closing: boolean; close: () => void } {
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!closing) return;
    const gone = () => setClosing(false);
    const hidden = Keyboard.addListener('keyboardDidHide', gone);
    const timeout = setTimeout(gone, KEYBOARD_WAIT_MS);
    return () => {
      hidden.remove();
      clearTimeout(timeout);
    };
  }, [closing]);
  const close = useCallback(() => {
    setClosing(Keyboard.isVisible());
    Keyboard.dismiss();
  }, []);
  return { closing, close };
}
