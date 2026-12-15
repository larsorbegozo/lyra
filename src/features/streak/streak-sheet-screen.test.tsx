import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { StreakSheetScreen } from './streak-sheet-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { back: jest.fn(), replace: jest.fn() },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});

describe('StreakSheetScreen', () => {
  it('says what the streak is today and leads on to Estadísticas', async () => {
    const db = createTestDatabase();
    await migrate(db);
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
    await renderThemed(<StreakSheetScreen />);
    expect(await screen.findByText('Hoy todavía no cuenta. Una sesión mantiene la racha.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver estadísticas' }));
    expect(router.replace).toHaveBeenCalledWith('/stats');
  });
});
