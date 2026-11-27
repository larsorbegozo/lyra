import type { TFunction } from 'i18next';

import type { ReminderMessage } from '@/core/reminder';
import { loadReminderSettings } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { APP_NAME } from '@/ui/brand';

import { hasNotificationPermission, replaceScheduledNotifications } from './notifications';
import { loadReminderPlan } from './reminder-data';

function body(message: ReminderMessage, t: TFunction): string {
  if (message.kind === 'streak') return t('reminder.streak', { count: message.days });
  if (message.kind === 'reviews') return t('reminder.reviews', { count: message.count });
  return t('reminder.newWords');
}

/**
 * Schedules the coming week from what the phone holds now. Safe to repeat. This is also the only path that cancels: with
 * the reminder off or the permission gone, the plan is empty.
 */
export async function scheduleReminders(db: SqlDatabase, t: TFunction, now: Date): Promise<void> {
  const [{ enabled, time }, permitted] = await Promise.all([loadReminderSettings(db), hasNotificationPermission()]);
  const plan = enabled && permitted ? await loadReminderPlan(db, time, now) : [];
  await replaceScheduledNotifications(
    plan.map(({ at, message }) => ({ at, title: APP_NAME, body: body(message, t) })),
    t('reminder.channel'),
  );
}
