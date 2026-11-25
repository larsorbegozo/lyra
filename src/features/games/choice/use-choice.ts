import { useState } from 'react';

import { audioSource } from '@/data/audio-source';
import type { StoredWord } from '@/data/word-repository';
import { useClipPlayer } from '@/features/audio/use-clip-player';

import { clock } from '../clock';
import type { OnAnswer } from '../game';

export interface Clip {
  onPlay: () => void;
  playing: boolean;
}

export interface Choice {
  /** The option's word id the learner tapped, or null before they have answered. */
  chosen: string | null;
  outcome: 'correct' | 'wrong' | null;
  choose: (optionWordId: string) => void;
  /** A recording of this word's pack as something an AudioButton can play, or null when there is none. */
  clipFor: (path: string | null) => Clip | null;
}

/**
 * The state every one-word, pick-one game shares: the first tap is the answer (reported once, with its response time),
 * later taps are ignored, and recordings play one at a time.
 */
export function useChoice(word: StoredWord, onAnswer: OnAnswer): Choice {
  const clips = useClipPlayer();
  const [shownAt] = useState(clock);
  const [chosen, setChosen] = useState<string | null>(null);

  const choose = (optionWordId: string) => {
    if (chosen !== null) return;
    setChosen(optionWordId);
    onAnswer({ wordId: word.id, correct: optionWordId === word.id, hintsUsed: 0, responseTimeMs: clock() - shownAt });
  };
  const clipFor = (path: string | null): Clip | null => {
    const source = audioSource(word.packId, path);
    return source === null ? null : { onPlay: () => clips.play(source), playing: clips.isPlaying(source) };
  };
  let outcome: Choice['outcome'] = null;
  if (chosen !== null) outcome = chosen === word.id ? 'correct' : 'wrong';
  return { chosen, outcome, choose, clipFor };
}
