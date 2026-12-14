import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { FONT_CREDITS, licensePage } from './app-credits';
import { CreditsScreen } from './credits-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { back: jest.fn() },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});

const sources = BUNDLED_PACKS.flatMap((pack) => pack.sources);

async function show() {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<CreditsScreen />);
}

describe('CreditsScreen', () => {
  it('shows the attribution and license of every source of the installed packs', async () => {
    await show();
    expect(await screen.findByText('Palabras en inglés')).toBeOnTheScreen();
    for (const source of sources) {
      expect(screen.getAllByText(source.attribution!).length).toBeGreaterThan(0);
      expect(screen.getAllByLabelText(`Licencia: ${source.license}`).length).toBeGreaterThan(0);
    }
    expect(screen.getByText(/se comparte bajo CC BY-SA 4.0/)).toBeOnTheScreen();
    expect(screen.queryByText('Tipografía Figtree')).toBeNull();
  });

  it('opens one section at a time, and closes it again', async () => {
    await show();
    const words = await screen.findByRole('button', { name: 'Palabras en inglés' });
    expect(words).toBeExpanded();

    await fireEvent.press(screen.getByRole('button', { name: 'La app' }));
    expect(screen.getByText('Tipografía Figtree')).toBeOnTheScreen();
    expect(words).toBeCollapsed();

    await fireEvent.press(screen.getByRole('button', { name: 'La app' }));
    expect(screen.queryByText('Tipografía Figtree')).toBeNull();
  });

  it('has a license page for every license the app and its packs name', () => {
    for (const { license } of [...sources, ...FONT_CREDITS]) expect(licensePage(license)).toBeDefined();
  });

  it('opens a source in the in-app browser and closes', async () => {
    await show();
    await screen.findByText('Palabras en inglés');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Ver fuente' })[0]!);
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(sources.find((source) => source.url)!.url);

    await fireEvent.press(screen.getByRole('button', { name: 'Volver' }));
    expect(router.back).toHaveBeenCalled();
  });
});
