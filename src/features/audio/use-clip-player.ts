import { useAudioPlayer } from 'expo-audio';
import { useCallback } from 'react';

/** Plays one short recording at a time: starting a new one replaces whatever was playing. Released on unmount. */
export function useClipPlayer(): (source: number) => void {
  const player = useAudioPlayer(null);
  return useCallback(
    (source: number) => {
      player.replace(source);
      player.play();
    },
    [player],
  );
}
