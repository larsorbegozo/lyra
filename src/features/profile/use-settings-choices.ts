import { useEffect, useState } from 'react';

import type { DailyGoal } from '@/core/stats';
import {
  loadDailyGoal,
  loadPreferences,
  saveDailyGoal,
  savePreference,
} from '@/data/settings-repository';
import type { Preferences } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { setFeedbackEnabled } from '@/ui/feedback';

export interface Choices {
  preferences: Preferences;
  goal: DailyGoal;
}

export interface SettingsChoices {
  /** Null while they are being read. */
  choices: Choices | null;
  /** Reading or saving one failed. */
  failed: boolean;
  changeGoal: (goal: DailyGoal) => void;
  changeSwitch: (name: keyof Preferences, on: boolean) => void;
}

/**
 * What the learner chose for this phone (design/DESIGN.md §14 Profile): the daily goal and the switches. A
 * choice shows at once and is saved behind it.
 */
export function useSettingsChoices(db: SqlDatabase): SettingsChoices {
  const [choices, setChoices] = useState<Choices | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([loadPreferences(db), loadDailyGoal(db)]).then(
      ([preferences, goal]) => setChoices({ preferences, goal }),
      (error: unknown) => {
        console.error('The settings could not be read.', error);
        setFailed(true);
      },
    );
  }, [db]);

  const choose = (changed: Partial<Choices>, saving: Promise<void>) => {
    setChoices((current) => current && { ...current, ...changed });
    saving.catch((error: unknown) => {
      console.error('The setting could not be saved.', error);
      setFailed(true);
    });
  };

  return {
    choices,
    failed,
    changeGoal: (goal) => choose({ goal }, saveDailyGoal(db, goal, new Date())),
    changeSwitch: (name, on) => {
      if (choices === null) return;
      const preferences = { ...choices.preferences, [name]: on };
      setFeedbackEnabled(preferences);
      choose({ preferences }, savePreference(db, name, on, new Date()));
    },
  };
}
