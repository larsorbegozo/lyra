import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Appearance } from 'react-native';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { loadDailyGoal, loadPreferences, loadThemeChoice, saveProfile } from '@/data/settings-repository';
import { createTestDatabase } from '@/data/test-database';
import { useSignedInEmail } from '@/features/auth/use-signed-in-email';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { ProfileScreen } from './profile-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('@/features/auth/use-signed-in-email', () => ({ useSignedInEmail: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { back: jest.fn(), push: jest.fn() },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});
jest.mock('expo-haptics', () => ({}));

async function show({ name, withPack = false }: { name?: string; withPack?: boolean } = {}) {
  const db = createTestDatabase();
  await migrate(db);
  if (withPack) await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  if (name) await saveProfile(db, { name, avatar: 'auto' }, new Date('2026-02-01T09:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<ProfileScreen />);
  return db;
}

describe('ProfileScreen', () => {
  beforeEach(() => {
    jest.mocked(router.push).mockClear();
    jest.mocked(router.back).mockClear();
    jest.mocked(useSignedInEmail).mockReturnValue(null);
  });

  describe('the header', () => {
    it('shows the name, and "Tú" before there is one', async () => {
      await show({ name: 'Lars' });
      expect(await screen.findByText('Lars')).toBeOnTheScreen();
    });

    it('says "Tú" while no name was written', async () => {
      await show();
      expect(await screen.findByText('Tú')).toBeOnTheScreen();
    });

    it('opens the sheet that edits the avatar and the name from the avatar', async () => {
      await show({ name: 'Lars' });
      await fireEvent.press(await screen.findByRole('button', { name: 'Editar perfil' }));
      expect(router.push).toHaveBeenCalledWith('/edit-profile');
    });

    it('closes', async () => {
      await show();
      await fireEvent.press(await screen.findByRole('button', { name: 'Cerrar' }));
      expect(router.back).toHaveBeenCalled();
    });

    it('says nothing about learning before there is a language and an answer', async () => {
      await show({ withPack: true });
      await screen.findByRole('button', { name: /llaves?$/ });
      expect(screen.queryByText(/Aprendiendo .* desde/)).toBeNull();
    });
  });

  describe('the stat tiles', () => {
    it('each open where it is explained', async () => {
      await show({ withPack: true });
      await fireEvent.press(await screen.findByRole('button', { name: '0 días de racha' }));
      expect(router.push).toHaveBeenLastCalledWith('/stats');
      await fireEvent.press(screen.getByRole('button', { name: '0 palabras' }));
      expect(router.push).toHaveBeenLastCalledWith('/words');
      await fireEvent.press(screen.getByRole('button', { name: '0 llaves' }));
      expect(router.push).toHaveBeenLastCalledWith('/keys');
    });
  });

  describe('the settings', () => {
    it('shows every switch on and saves the one turned off', async () => {
      const db = await show();
      const listening = await screen.findByRole('switch', { name: /Juegos de escucha/ });
      expect(screen.getAllByRole('switch', { checked: true })).toHaveLength(4);
      await fireEvent.press(listening);
      await waitFor(async () => expect((await loadPreferences(db)).listeningGames).toBe(false));
      expect(screen.getAllByRole('switch', { checked: true })).toHaveLength(3);
    });

    it('starts with a daily goal of 20 and saves the one chosen', async () => {
      const db = await show();
      expect(await screen.findByRole('radio', { name: '20 respuestas al día', checked: true })).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('radio', { name: '50 respuestas al día' }));
      await waitFor(async () => expect(await loadDailyGoal(db)).toBe(50));
      expect(screen.getByRole('radio', { name: '50 respuestas al día', checked: true })).toBeOnTheScreen();
    });

    it('follows the phone until another theme is chosen, then applies and saves it', async () => {
      const apply = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => undefined);
      const db = await show();
      expect(await screen.findByRole('radio', { name: 'Automático', checked: true })).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('radio', { name: 'Oscuro' }));
      expect(apply).toHaveBeenLastCalledWith('dark');
      await waitFor(async () => expect(await loadThemeChoice(db)).toBe('dark'));
      await fireEvent.press(screen.getByRole('radio', { name: 'Automático' }));
      expect(apply).toHaveBeenLastCalledWith('unspecified');
    });
  });

  describe('the rows that lead elsewhere', () => {
    it('opens Estadísticas, Nivel and Créditos', async () => {
      await show({ withPack: true });
      await fireEvent.press(await screen.findByRole('button', { name: /^Estadísticas\./ }));
      expect(router.push).toHaveBeenLastCalledWith('/stats');
      await fireEvent.press(screen.getByRole('button', { name: /^Nivel\./ }));
      expect(router.push).toHaveBeenLastCalledWith('/level');
      await fireEvent.press(screen.getByRole('button', { name: 'Créditos' }));
      expect(router.push).toHaveBeenLastCalledWith('/credits');
    });
  });

  describe('the account', () => {
    it('invites a signed-out learner to save their progress', async () => {
      await show();
      expect(await screen.findByText('Guarda tu progreso')).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
      expect(router.push).toHaveBeenLastCalledWith('/account');
    });

    it('shows the address of a signed-in learner as a row that opens Cuenta', async () => {
      jest.mocked(useSignedInEmail).mockReturnValue('lars@example.com');
      await show();
      expect(screen.queryByText('Guarda tu progreso')).toBeNull();
      await fireEvent.press(await screen.findByRole('button', { name: 'Cuenta. lars@example.com' }));
      expect(router.push).toHaveBeenLastCalledWith('/account');
    });
  });
});
