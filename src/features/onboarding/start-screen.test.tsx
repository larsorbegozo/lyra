import { screen } from '@testing-library/react-native';

import { migrate } from '@/data/migrate';
import { saveOnboardingDone } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { StartScreen } from './start-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('@/features/home/home-screen', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { HomeScreen: () => <Text>{'home'}</Text> };
});
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    Redirect: ({ href }: { href: string }) => <Text>{href}</Text>,
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

async function show(prepare?: (db: SqlDatabase) => Promise<void>) {
  const db = createTestDatabase();
  await migrate(db);
  await prepare?.(db);
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 0 });
  await renderThemed(<StartScreen />);
}

describe('StartScreen', () => {
  it('sends someone who has not started to onboarding', async () => {
    await show();
    expect(await screen.findByText('/onboarding')).toBeOnTheScreen();
  });

  it('opens Home once onboarding is done', async () => {
    await show((db) => saveOnboardingDone(db, new Date()));
    expect(await screen.findByText('home')).toBeOnTheScreen();
  });
});
