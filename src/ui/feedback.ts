import { createAudioPlayer } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import correct from '../../assets/sounds/correct.wav';
import milestone from '../../assets/sounds/milestone.wav';
import sessionComplete from '../../assets/sounds/session-complete.wav';
import wrong from '../../assets/sounds/wrong.wav';

// What is heard and felt at the moments of design/DESIGN.md §7. Both only reinforce what is also seen, never replace it.
// The sounds follow the phone's media volume, like word recordings.

// Android's success notification is two pulses a tenth of a second apart, which feels like two events. There it is one
// confirm tick instead, or one firm tap on a phone that cannot do that one (design/DESIGN.md §7).
const success = () =>
  Platform.OS === 'android'
    ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm).catch(() =>
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
      )
    : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

const moments = {
  correct: { sound: correct, haptic: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light) },
  wrong: { sound: wrong, haptic: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium) },
  sessionComplete: { sound: sessionComplete, haptic: success },
  milestone: { sound: milestone, haptic: success },
};

type FeedbackMoment = keyof typeof moments;

// The learner's switches (Ajustes). Kept here so that no component that gives feedback has to know about settings.
let enabled = { haptics: true, sounds: true };

export function setFeedbackEnabled({ haptics, sounds }: typeof enabled): void {
  enabled = { haptics, sounds };
}

const players = new Map<FeedbackMoment, AudioPlayer>();

function playerFor(moment: FeedbackMoment): AudioPlayer {
  const existing = players.get(moment);
  if (existing !== undefined) return existing;
  const player = createAudioPlayer(moments[moment].sound);
  players.set(moment, player);
  return player;
}

/** Loads the sounds ahead of the first answer, so that one is not late. */
export function prepareFeedback(): void {
  try {
    (Object.keys(moments) as FeedbackMoment[]).forEach(playerFor);
  } catch (error) {
    console.warn('The sounds could not be loaded.', error);
  }
}

async function playSound(moment: FeedbackMoment): Promise<void> {
  const player = playerFor(moment);
  // A player stays at the end of what it played.
  await player.seekTo(0);
  player.play();
}

/**
 * The haptic and the sound of a moment, each unless the learner turned it off. `sound: false` is for a moment where a
 * word's recording plays instead. A device that cannot do either is ignored: feedback must never break a session.
 */
export function giveFeedback(moment: FeedbackMoment, { sound = true }: { sound?: boolean } = {}): void {
  if (enabled.haptics) moments[moment].haptic().catch(() => undefined);
  if (enabled.sounds && sound) playSound(moment).catch(() => undefined);
}

/** The tick of moving between tabs: haptic only, no sound. */
export function giveSelectionTick(): void {
  if (enabled.haptics) Haptics.selectionAsync().catch(() => undefined);
}
