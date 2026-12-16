import type { TFunction } from 'i18next';

import type { StreakMoment } from '@/core/stats';

/** The line of a moment that has one of its own, or null for an ordinary day. */
export function ownLine(streak: StreakMoment, t: TFunction): string | null {
  if (streak.kind === 'first') return t('study.streakFirst');
  if (streak.kind === 'again') return t('study.streakAgain', { count: streak.best });
  if (streak.kind === 'milestone') return t(`study.milestone${streak.days}`);
  return null;
}
