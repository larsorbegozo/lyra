import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { loadRunChoice, saveRunChoice } from '@/data/settings-repository';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { ContrarrelojSetupScreen } from './setup-screen';
import { databaseWithTaughtWords } from './test-taught';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), back: jest.fn(), dismissTo: jest.fn() },
    useIsFocused: () => true,
    Stack: { Screen: () => null },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

jest.setTimeout(30_000);

describe('ContrarrelojSetupScreen', () => {
  it('offers the three formats with their records, starting on the one played last', async () => {
    const db = await databaseWithTaughtWords(12);
    await saveRunChoice(db, { format: 'choose', clock: 'fixed-60' }, new Date());
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
    await renderThemed(<ContrarrelojSetupScreen />);

    expect(await screen.findByRole('radio', { name: /^Elige entre 4\.[\s\S]*Sin récord$/, checked: true })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('radio', { name: /^Une las parejas\./ }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Recarga' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Jugar' }));

    const chosen = { format: 'match', clock: 'refill' };
    expect(router.push).toHaveBeenCalledWith({ pathname: '/contrarreloj/run', params: chosen });
    expect(await loadRunChoice(db)).toEqual(chosen);
  });

  it('sends a learner with too few words to Palabras', async () => {
    const db = await databaseWithTaughtWords(3);
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
    await renderThemed(<ContrarrelojSetupScreen />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Ir a Palabras' }));

    expect(router.dismissTo).toHaveBeenCalledWith('/words');
    expect(screen.queryByRole('button', { name: 'Jugar' })).toBeNull();
  });
});
