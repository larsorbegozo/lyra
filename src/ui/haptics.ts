import * as Haptics from 'expo-haptics';

/** Haptic feedback for the moments in design/DESIGN.md §7. Haptics only reinforce what is also seen, never replace it. */
export const haptics = {
  correct: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  wrong: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  sessionComplete: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
};

// The learner's switch (Ajustes). Kept here so that no component that gives feedback has to know about settings.
let enabled = true;

export function setHapticsEnabled(on: boolean): void {
  enabled = on;
}

/**
 * Runs a haptic, unless the learner turned vibration off. A device that cannot vibrate is ignored: feedback must never
 * break a session.
 */
export function play(haptic: () => Promise<void>): void {
  if (enabled) haptic().catch(() => undefined);
}
