import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { renderThemed } from '@/ui/render-themed';

import { RestoreScreen } from './restore-screen';
import { syncProgress } from './sync-progress';

jest.mock('expo-router', () => ({ router: { back: jest.fn() }, useIsFocused: () => true }));
jest.mock('@/features/startup/database-provider', () => ({ useDatabase: () => ({ db: {}, startupMs: 1 }) }));
const mockSummary = jest.fn();
jest.mock('@/features/profile/use-profile-summary', () => ({ useProfileSummary: () => mockSummary() }));

const ready = (knownWords: number, streakDays: number) => ({
  status: 'ready',
  data: { knownWords, streakDays, keys: 0, targetLanguage: 'en', since: null },
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  syncProgress.reset();
  mockSummary.mockReturnValue(ready(286, 12));
});
afterEach(() => jest.useRealTimers());

describe('RestoreScreen', () => {
  it('shows the steps while bringing, and a way out after a while', async () => {
    await renderThemed(<RestoreScreen />);
    await act(async () => {
      syncProgress.begin();
      syncProgress.count({ restored: 412 });
      syncProgress.reach('journey');
    });
    expect(screen.getByRole('header', { name: 'Recuperando tu progreso' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Respuestas: hecho')).toBeOnTheScreen();
    expect(screen.getByText('412 respuestas')).toBeOnTheScreen();
    expect(screen.getByLabelText('Racha y partes: en curso')).toBeOnTheScreen();
    expect(screen.getByLabelText('Perfil: esperando')).toBeOnTheScreen();
    expect(screen.queryByText('Seguir mientras termina')).toBeNull();

    await act(async () => void jest.advanceTimersByTime(4000));
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir mientras termina' }));
    expect(router.back).toHaveBeenCalled();
  });

  it('says what came back when the pass is done, and leaves with one button', async () => {
    await renderThemed(<RestoreScreen />);
    await act(async () => {
      syncProgress.begin();
      syncProgress.count({ restored: 412, sent: 5 });
      syncProgress.finish();
      jest.advanceTimersByTime(800);
    });
    expect(screen.getByRole('header', { name: '¡Todo en su sitio!' })).toBeOnTheScreen();
    expect(screen.getByLabelText('286 palabras conocidas')).toBeOnTheScreen();
    expect(screen.getByText('286')).toBeOnTheScreen();
    expect(screen.getByLabelText('Racha de 12 días')).toBeOnTheScreen();
    expect(screen.getByText('12 días')).toBeOnTheScreen();
    expect(screen.getByText('Lo que estudiaste en este teléfono ya está en tu cuenta.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));
    expect(router.back).toHaveBeenCalled();
  });

  it('skips the numbers for a new account with nothing on either side', async () => {
    mockSummary.mockReturnValue(ready(0, 0));
    await renderThemed(<RestoreScreen />);
    await act(async () => {
      syncProgress.begin();
      syncProgress.finish();
      jest.advanceTimersByTime(800);
    });
    expect(screen.getByText('Tu progreso se guardará en tu cuenta.')).toBeOnTheScreen();
    expect(screen.queryByText(/palabras conocidas/)).toBeNull();
    expect(screen.queryByText(/Lo que estudiaste/)).toBeNull();
  });

  it('says so when the phone is offline', async () => {
    await renderThemed(<RestoreScreen />);
    await act(async () => {
      syncProgress.begin();
      syncProgress.fail(true);
      jest.advanceTimersByTime(800);
    });
    expect(screen.getByRole('header', { name: 'Sin conexión' })).toBeOnTheScreen();
    expect(screen.getByText('Cuando vuelva la conexión, sincronizaremos el resto.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Seguir' })).toBeOnTheScreen();
  });

  it('is plain about a pass that stopped partway for another reason, without blaming the connection', async () => {
    await renderThemed(<RestoreScreen />);
    await act(async () => {
      syncProgress.begin();
      syncProgress.fail(false);
      jest.advanceTimersByTime(800);
    });
    expect(screen.getByRole('header', { name: 'Ahora no se pudo' })).toBeOnTheScreen();
    expect(screen.queryByText(/conexión/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Seguir' })).toBeOnTheScreen();
  });
});
