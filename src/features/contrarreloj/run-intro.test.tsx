import { act, fireEvent, screen } from '@testing-library/react-native';

import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';
import { duration } from '@/ui/theme';

import { ContrarrelojRunScreen } from './run-screen';
import { databaseWithTaughtWords } from './test-taught';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-audio', () => ({ useAudioPlayer: jest.fn(), useAudioPlayerStatus: jest.fn(), createAudioPlayer: () => ({ seekTo: () => Promise.resolve(), play: jest.fn() }) }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));
let mockFormat: string;
let mockClock: string;
jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  Stack: { Screen: () => null },
  useIsFocused: () => true,
  useLocalSearchParams: () => ({ format: mockFormat, clock: mockClock }),
}));

jest.setTimeout(30_000);

describe('the intro of a Contrarreloj run', () => {
  it.each([
    ['yes-no', 'fixed-60', 'Sí o no · 60 segundos'],
    ['choose', 'refill', 'Elige entre 4 · Recarga'],
    ['match', 'fixed-60', 'Une las parejas · 60 segundos'],
  ])('names the mode being played: %s with %s', async (format, clock, subtitle) => {
    mockFormat = format;
    mockClock = clock;
    jest.mocked(useDatabase).mockReturnValue({ db: await databaseWithTaughtWords(12), startupMs: 1 });
    await renderThemed(<ContrarrelojRunScreen />);
    expect(screen.getByRole('button', { name: `Contrarreloj, ${subtitle}` })).toBeOnTheScreen();
    expect(screen.getByText(subtitle)).toBeOnTheScreen();
    // The count has not started behind it.
    expect(screen.queryByText('Prepárate')).toBeNull();
    await screen.unmount();
  });

  it('starts the count once the intro goes, or at a tap', async () => {
    mockFormat = 'yes-no';
    mockClock = 'fixed-60';
    jest.mocked(useDatabase).mockReturnValue({ db: await databaseWithTaughtWords(12), startupMs: 1 });
    await renderThemed(<ContrarrelojRunScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /^Contrarreloj, / }));
    expect(await screen.findByText('Prepárate')).toBeOnTheScreen();
    await act(() => new Promise((resolve) => setTimeout(resolve, duration.slow)));
    await screen.unmount();
  });
});
