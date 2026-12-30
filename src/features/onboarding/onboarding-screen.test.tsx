import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { BackHandler } from 'react-native';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import {
  loadOnboardingDone,
  loadSessionSize,
  loadStartLevel,
  saveSessionSize,
  saveStartLevel,
} from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { OnboardingScreen } from './onboarding-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('@/features/auth/use-supabase-client', () => ({ useSupabaseClient: () => mockClient }));
// The session and the account card have their own tests; here only what onboarding asks of them matters.
jest.mock('@/features/games/study-session-screen', () => {
  const { Pressable, Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    StudySessionScreen: ({
      plan,
      guided,
    }: {
      plan: import('@/features/games/session-runner').SessionPlan;
      guided: import('@/features/games/study-session-screen').GuidedSession;
    }) => (
      <>
        <Text>{`session of ${plan.kind === 'aprender' ? plan.size : 'repaso'}`}</Text>
        {(['onClose', 'onResults', 'onContinue'] as const).map((name) => (
          <Pressable key={name} accessibilityRole="button" accessibilityLabel={name} onPress={guided[name]}>
            <Text>{name}</Text>
          </Pressable>
        ))}
      </>
    ),
  };
});
jest.mock('@/features/placement/placement-screen', () => {
  const { Pressable, Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    PlacementScreen: (props: { onPlaced: () => void; onContinue: () => void; onFromZero: () => void }) => (
      <>
        <Text>{'placement test'}</Text>
        {(['onPlaced', 'onContinue', 'onFromZero'] as const).map((name) => (
          <Pressable key={name} accessibilityRole="button" accessibilityLabel={name} onPress={props[name]}>
            <Text>{name}</Text>
          </Pressable>
        ))}
      </>
    ),
  };
});
jest.mock('@/features/auth/account-screen', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { AccountPanel: () => <Text>{'account card'}</Text> };
});
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), replace: jest.fn() },
    Stack: { Screen: () => null },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});

/** Null (a build without Supabase) unless a test signs someone in. */
let mockClient: unknown = null;
type Session = { user: { id: string; email: string } } | null;
let emit: (session: Session) => void;
const fakeClient = {
  auth: {
    onAuthStateChange: (listener: (event: string, session: Session) => void) => {
      emit = (session) => listener('change', session);
      return { data: { subscription: { unsubscribe: jest.fn() } } };
    },
  },
};

/** The hardware back button: the latest listener, as Android calls it. */
let pressBack: () => boolean | null | undefined;

beforeEach(() => {
  jest.clearAllMocks();
  mockClient = null;
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
    pressBack = () => handler({ timeStamp: 0 } as Parameters<typeof handler>[0]);
    return { remove: jest.fn() };
  });
});

async function show(prepare?: (db: SqlDatabase) => Promise<void>): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  await prepare?.(db);
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 0 });
  await renderThemed(<OnboardingScreen />);
  return db;
}

const press = (name: string, role: 'button' | 'radio' = 'button') =>
  fireEvent.press(screen.getByRole(role, { name }));

describe('OnboardingScreen', () => {
  it('lets the splash of a cold start go once there is a step to show', async () => {
    const db = createTestDatabase();
    await migrate(db);
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 0 });
    jest.mocked(SplashScreen.hide).mockClear();
    await renderThemed(<OnboardingScreen />);
    await waitFor(() => expect(SplashScreen.hide).toHaveBeenCalled());
  });

  it('goes from the welcome to the first session, saving each choice', async () => {
    const db = await show();
    expect(await screen.findByText('Aprende inglés a tu ritmo, palabra por palabra.')).toBeOnTheScreen();
    await press('Empezar');

    expect(screen.getByText('Elige tu punto de partida en inglés.')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Empiezo de cero. Voy a la primera lección.' })).toBeChecked();
    await press('Ya sé algo. Hago una prueba de nivel.', 'radio');
    await press('Continuar');

    expect(screen.getByText('placement test')).toBeOnTheScreen();
    expect(await loadStartLevel(db)).toBeNull();
    await press('onPlaced');
    await waitFor(async () => expect(await loadStartLevel(db)).toBe('know-some'));
    await press('onContinue');

    // Nothing is chosen after the test: the path starts where it left the learner.
    expect(await screen.findByText('Unos 5 minutos por sesión.')).toBeOnTheScreen();
    expect(await loadOnboardingDone(db)).toBe(false);
    await press('10 palabras', 'radio');
    expect(screen.getByText('Unos 3 minutos por sesión.')).toBeOnTheScreen();
    await press('Empezar a aprender');

    expect(await screen.findByText('session of 12')).toBeOnTheScreen();
    expect(await loadSessionSize(db)).toBe(10);
    expect(await loadOnboardingDone(db)).toBe(false);
  });

  /** Resumes at the first session, as after closing the app during it. */
  const startedSession = async (db: SqlDatabase) => {
    await saveStartLevel(db, 'from-zero', new Date());
    await saveSessionSize(db, 20, new Date());
  };

  it('goes back to the first session when the app was closed during it, and from it to the size', async () => {
    await show(startedSession);
    await fireEvent.press(await screen.findByRole('button', { name: 'onClose' }));
    expect(screen.getByText('Elige tu ritmo')).toBeOnTheScreen();
  });

  it('is done as soon as the results show, and goes home when there is no account to offer', async () => {
    const db = await show(startedSession);
    await fireEvent.press(await screen.findByRole('button', { name: 'onResults' }));
    await waitFor(async () => expect(await loadOnboardingDone(db)).toBe(true));
    await press('onContinue');
    expect(router.replace).toHaveBeenCalledWith('/');
  });

  it('offers an account after the results, which can be skipped by the button or by back', async () => {
    mockClient = fakeClient;
    await show(startedSession);
    await fireEvent.press(await screen.findByRole('button', { name: 'onContinue' }));
    await act(async () => emit(null));
    expect(screen.getByText('account card')).toBeOnTheScreen();

    await press('Ahora no');
    expect(router.replace).toHaveBeenCalledWith('/');
    let handled: boolean | null | undefined;
    await act(async () => {
      handled = pressBack();
    });
    expect(handled).toBe(true);
    expect(router.replace).toHaveBeenCalledTimes(2);

    await act(async () => emit({ user: { id: 'u1', email: 'someone@example.com' } }));
    expect(screen.getByRole('button', { name: 'Listo' })).toBeOnTheScreen();
  });

  it('lets someone who knows some start from zero from the test', async () => {
    const db = await show();
    await press('Empezar');
    await press('Ya sé algo. Hago una prueba de nivel.', 'radio');
    await press('Continuar');
    await press('onFromZero');
    expect(await screen.findByText('Elige tu ritmo')).toBeOnTheScreen();
    expect(await loadStartLevel(db)).toBe('from-zero');
  });

  it('sends a returning learner to Cuenta', async () => {
    await show();
    await fireEvent.press(await screen.findByRole('button', { name: 'Iniciar sesión' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/account', params: { from: 'welcome' } });
  });

  it('is done once a returning learner signs in, but not for a session that was already there', async () => {
    mockClient = fakeClient;
    const db = await show();
    await screen.findByRole('button', { name: 'Iniciar sesión' });
    const learner = { user: { id: 'u1', email: 'someone@example.com' } };

    await act(async () => emit(learner));
    expect(await loadOnboardingDone(db)).toBe(false);

    await act(async () => emit(null));
    await act(async () => emit(learner));
    await waitFor(async () => expect(await loadOnboardingDone(db)).toBe(true));
  });

  it('resumes after the level when it was already chosen, and goes back one step at a time', async () => {
    await show((db) => saveStartLevel(db, 'know-some', new Date()));
    expect(await screen.findByText('Elige tu ritmo')).toBeOnTheScreen();

    let handled: boolean | null | undefined;
    await act(async () => {
      handled = pressBack();
    });
    expect(handled).toBe(true);
    expect(screen.getByRole('radio', { name: /^Ya sé algo/ })).toBeChecked();

    await press('Atrás');
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeOnTheScreen();
    // On the first step Android's back is left alone.
    await act(async () => {
      handled = pressBack();
    });
    expect(handled).toBe(false);
  });
});
