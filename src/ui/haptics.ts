import * as Haptics from 'expo-haptics';

/** Haptic feedback for the moments in design/DESIGN.md §7. Haptics only reinforce what is also seen, never replace it. */
export const haptics = {
  correct: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  wrong: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  sessionComplete: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
};

/** Runs a haptic and ignores a device that cannot vibrate: feedback must never break a session. */
export function play(haptic: () => Promise<void>): void {
  haptic().catch(() => undefined);
}
