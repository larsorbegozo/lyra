import { useEffect, useState } from 'react';

import type { DailyGoal } from '@/core/stats';
import {
  loadDailyGoal,
  loadPreferences,
  loadThemeChoice,
  saveDailyGoal,
  savePreference,
  saveThemeChoice,
} from '@/data/settings-repository';
import type { Preferences, ThemeChoice } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { setFeedbackEnabled } from '@/ui/feedback';
import { applyThemeChoice } from '@/ui/theme';

export interface Choices {
  preferences: Preferences;
  goal: DailyGoal;
  theme: ThemeChoice;
}

export interface SettingsChoices {
  /** Null while they are being read. */
  choices: Choices | null;
  /** Reading or saving one failed. */
  failed: boolean;
  changeGoal: (goal: DailyGoal) => void;
  changeTheme: (theme: ThemeChoice) => void;
  changeSwitch: (name: keyof Preferences, on: boolean) => void;
}

/**
 * What the learner chose for this phone (design/DESIGN.md §14 Profile): the daily goal, the theme and the switches. A
 * choice shows at once and is saved behind it.
 */
export function useSettingsChoices(db: SqlDatabase): SettingsChoices {
  const [choices, setChoices] = useState<Choices | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([loadPreferences(db), loadDailyGoal(db), loadThemeChoice(db)]).then(
      ([preferences, goal, theme]) => setChoices({ preferences, goal, theme }),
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
    changeTheme: (theme) => {
      applyThemeChoice(theme);
      choose({ theme }, saveThemeChoice(db, theme, new Date()));
    },
    changeSwitch: (name, on) => {
      if (choices === null) return;
      const preferences = { ...choices.preferences, [name]: on };
      setFeedbackEnabled(preferences);
      choose({ preferences }, savePreference(db, name, on, new Date()));
    },
  };
}
