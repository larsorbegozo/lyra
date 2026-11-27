import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { useDatabase } from '@/features/startup/database-provider';
import { createSyncer } from '@/features/sync/syncer';

import { setReminderRequest } from './request-reminders';
import { scheduleReminders } from './schedule-reminders';

/**
 * Mounted once, below the database. Renders nothing. Schedules the reminders on start, every time the app comes to the
 * foreground and whenever something asks (`requestReminders`), one pass at a time.
 */
export function ReminderRunner() {
  const { t } = useTranslation();
  const { db } = useDatabase();

  useEffect(() => {
    const request = createSyncer(
      () => scheduleReminders(db, t, new Date()),
      'The reminders could not be scheduled; they will be tried again.',
    );
    setReminderRequest(request);
    request();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') request();
    });
    return () => {
      subscription.remove();
      setReminderRequest(null);
    };
  }, [db, t]);

  return null;
}
