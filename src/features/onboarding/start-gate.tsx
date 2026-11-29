import { Redirect } from 'expo-router';
import { useCallback } from 'react';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { loadOnboardingDone } from '@/data/settings-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { useTheme } from '@/ui/theme';

/** In front of what the app opens on: onboarding for someone who has not started, the tabs for everyone else. */
export function StartGate({ children }: { children: ReactNode }) {
  const { db } = useDatabase();
  const { colors } = useTheme();
  const load = useCallback(() => loadOnboardingDone(db), [db]);
  const done = useFocusLoad(load, 'Whether onboarding is done');

  if (done.status === 'loading') return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  // If it cannot be read, Home is the safe side: nobody with progress is ever sent through onboarding.
  if (done.status === 'ready' && !done.data) return <Redirect href="/onboarding" />;
  return children;
}
