import { audioSource } from '@/data/audio-source';

import { useClipPlayer } from './use-clip-player';

/** A recording as something an AudioButton can play. */
export interface Clip {
  onPlay: () => void;
  playing: boolean;
}

/**
 * Plays the recordings of a word (its own and its example's), one at a time. `clipFor` gives what an AudioButton needs,
 * or null when the pack has no recording, so a screen shows a button only where there is something to play.
 */
export function useWordClips(): {
  play: (source: number) => void;
  clipFor: (packId: string, path: string | null) => Clip | null;
} {
  const clips = useClipPlayer();
  return {
    play: clips.play,
    clipFor(packId, path) {
      const source = audioSource(packId, path);
      return source === null ? null : { onPlay: () => clips.play(source), playing: clips.isPlaying(source) };
    },
  };
}
