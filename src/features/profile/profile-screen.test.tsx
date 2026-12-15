import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { saveProfile } from '@/data/settings-repository';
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
      await screen.findByRole('button', { name: /racha$/ });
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
    });
  });

  describe('the rows that lead elsewhere', () => {
    it('opens Estadísticas and Nivel', async () => {
      await show({ withPack: true });
      await fireEvent.press(await screen.findByRole('button', { name: /^Estadísticas\./ }));
      expect(router.push).toHaveBeenLastCalledWith('/stats');
      await fireEvent.press(screen.getByRole('button', { name: /^Prueba de nivel\./ }));
      expect(router.push).toHaveBeenLastCalledWith('/level');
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
