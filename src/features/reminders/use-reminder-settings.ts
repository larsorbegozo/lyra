import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { loadReminderSettings, saveReminderEnabled, saveReminderTime } from '@/data/settings-repository';
import type { ReminderSettings } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';

import { hasNotificationPermission, requestNotificationPermission } from './notifications';
import { loadLearnedTime } from './reminder-data';
import { requestReminders } from './request-reminders';

export interface ReminderState extends ReminderSettings {
  /** The system lets Lyra notify. */
  permitted: boolean;
  /** Null before there is enough to learn from. */
  learnedTime: number | null;
}

async function readState(db: SqlDatabase): Promise<ReminderState> {
  const [settings, permitted, learnedTime] = await Promise.all([
    loadReminderSettings(db),
    hasNotificationPermission(),
    loadLearnedTime(db),
  ]);
  return { ...settings, permitted, learnedTime };
}

/**
 * The reminder as Ajustes shows and changes it. Read again when the app comes back, since the permission can be changed
 * in the phone's settings.
 */
export function useReminderSettings(db: SqlDatabase) {
  const { t } = useTranslation();
  const [state, setState] = useState<ReminderState | null>(null);
  /** The learner just refused the permission. */
  const [refused, setRefused] = useState(false);
  const [failed, setFailed] = useState(false);

  const fail = useCallback((error: unknown) => {
    console.error('The reminder could not be read or saved.', error);
    setFailed(true);
  }, []);

  const show = useCallback((next: ReminderState) => {
    setState(next);
    if (next.permitted) setRefused(false);
  }, []);

  useEffect(() => {
    const refresh = () => readState(db).then(show, fail);
    void refresh();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refresh();
    });
    return () => subscription.remove();
  }, [db, show, fail]);

  const apply = (save: Promise<void>) => {
    save
      .then(() => readState(db))
      .then((next) => {
        show(next);
        requestReminders();
      })
      .catch(fail);
  };

  const turn = async (on: boolean) => {
    if (on && !(await requestNotificationPermission(t('reminder.channel')))) {
      setRefused(true);
      return;
    }
    await saveReminderEnabled(db, on, new Date());
  };

  return {
    state,
    blocked: refused || (state !== null && state.enabled && !state.permitted),
    failed,
    setOn: (on: boolean) => apply(turn(on)),
    setTime: (time: number | null) => {
      // Shown at once, so quick presses on the stepper each move from the last one.
      setState((current) => current && { ...current, time });
      apply(saveReminderTime(db, time, new Date()));
    },
  };
}
