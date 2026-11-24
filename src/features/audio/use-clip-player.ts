import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useState } from 'react';

export interface ClipPlayer {
  /** Plays a recording, replacing whatever was playing. */
  play: (source: number) => void;
  /** Whether this recording is the one playing right now (for the AudioButton's playing state). */
  isPlaying: (source: number) => boolean;
}

/** Plays one short recording at a time: starting a new one replaces whatever was playing. Released on unmount. */
export function useClipPlayer(): ClipPlayer {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [current, setCurrent] = useState<number | null>(null);
  const play = useCallback(
    (source: number) => {
      setCurrent(source);
      player.replace(source);
      player.play();
    },
    [player],
  );
  const isPlaying = useCallback((source: number) => status.playing && current === source, [status.playing, current]);
  return { play, isPlaying };
}
