import type { StreakMoment } from '@/core/stats';
import type { MascotPose } from '@/ui/mascot-poses';

/** How a session went, as Lyra reacts to it on its results (design/DESIGN.md §14, Session results). */
export type SessionMoment = 'key' | 'flawless' | 'tough' | 'done';

/** The first attempt at each word of a session: how many words, and how many were right. */
export interface SessionAnswers {
  total: number;
  correct: number;
}

/** Fewer words than this say too little to call a session flawless or tough. */
const FEWEST_TO_JUDGE = 3;
/** Under this share of right first attempts a session was a tough one. */
const TOUGH_UNDER = 0.6;

/** A key earned comes before how the answers went. */
export function sessionMoment({ total, correct }: SessionAnswers, keysEarned: number): SessionMoment {
  if (keysEarned > 0) return 'key';
  if (total < FEWEST_TO_JUDGE) return 'done';
  if (correct === total) return 'flawless';
  return correct / total < TOUGH_UNDER ? 'tough' : 'done';
}

/** She is never sad at the learner (design/DESIGN.md §10): a tough session makes her curious. */
export const SESSION_POSE: Record<SessionMoment, MascotPose> = {
  key: 'celebrating',
  flawless: 'surprised',
  tough: 'curious',
  done: 'celebrating',
};

/** Beside the streak's flame (§14): a restart is as happy as any other day, since no loss is ever shown. */
export const STREAK_POSE: Record<StreakMoment['kind'], MascotPose> = {
  first: 'curious',
  again: 'happy',
  milestone: 'celebrating',
  ongoing: 'happy',
};
