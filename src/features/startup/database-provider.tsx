import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { prepareAppDatabase } from '@/data/database';
import type { AppDatabase } from '@/data/database';
import { loadPreferences, loadThemeChoice } from '@/data/settings-repository';
import { prepareFeedback, setFeedbackEnabled } from '@/ui/feedback';
import { applyThemeChoice, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { useRevealApp } from './splash';

type StartupState = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; app: AppDatabase };

const DatabaseContext = createContext<AppDatabase | null>(null);

/** The database and its startup time. Only usable below `DatabaseProvider`, which renders its children once it is ready. */
export function useDatabase(): AppDatabase {
  const value = useContext(DatabaseContext);
  if (!value) throw new Error('useDatabase must be used inside DatabaseProvider.');
  return value;
}

/** Prepares the database (schema and bundled packs) before any screen that needs words is shown. */
export function DatabaseProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [state, setState] = useState<StartupState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    const prepare = async () => {
      const app = await prepareAppDatabase();
      // A setting that cannot be read keeps its default (switches on, the phone's theme): a preference never stops the
      // app from starting.
      await Promise.all([
        loadPreferences(app.db).then(
          ({ haptics, sounds }) => setFeedbackEnabled({ haptics, sounds }),
          (error: unknown) => console.error('The vibration and sound settings could not be read.', error),
        ),
        loadThemeChoice(app.db).then(applyThemeChoice, (error: unknown) =>
          console.error('The theme setting could not be read.', error),
        ),
      ]);
      prepareFeedback();
      return app;
    };
    prepare().then(
      (app) => active && setState({ status: 'ready', app }),
      (error: unknown) => {
        console.error('The app database could not be prepared.', error);
        if (active) setState({ status: 'failed' });
      },
    );
    return () => {
      active = false;
    };
  }, []);

  // There is no screen to wait for: say so at once.
  useRevealApp(state.status === 'failed');

  if (state.status === 'ready') {
    return <DatabaseContext.Provider value={state.app}>{children}</DatabaseContext.Provider>;
  }
  return (
    // The splash covers this, except when the start fails or takes longer than the splash waits.
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ThemedText variant="body">{t(state.status === 'failed' ? 'startup.failed' : 'startup.loading')}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.s6 },
});
