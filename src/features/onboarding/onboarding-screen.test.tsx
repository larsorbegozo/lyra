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
  saveStartingGroupIds,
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

const pack = BUNDLED_PACKS[0]!;
const titleOf = (id: string) => pack.groups.find((group) => group.id === id)!.title;
const suggested = pack.starterGroupIds.map(titleOf);
const others = pack.groups.filter((group) => !pack.starterGroupIds.includes(group.id)).map((group) => group.title);
/** A group's card, whose label is its title and its subtitle. */
const groupCard = (title: string) => screen.getByRole('checkbox', { name: new RegExp(`^${title}\\. `) });
const starterParts = (db: SqlDatabase) =>
  db.getAllAsync<{ part_id: string }>("SELECT part_id FROM part_unlocks WHERE source = 'starter' ORDER BY part_id", []);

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
    expect(await screen.findByText('Vocabulario que se queda. Unos minutos al día.')).toBeOnTheScreen();
    await press('Empezar');

    expect(screen.getByText('Vas a aprender inglés.')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Empiezo de cero' })).toBeChecked();
    await press('Sé algo. Haces una prueba corta para empezar en tu nivel.', 'radio');
    await press('Seguir');

    expect(screen.getByText('placement test')).toBeOnTheScreen();
    expect(await loadStartLevel(db)).toBeNull();
    await press('onPlaced');
    await waitFor(async () => expect(await loadStartLevel(db)).toBe('know-some'));
    await press('onContinue');

    // The groups the pack suggests are chosen already; nothing opens until the first session starts.
    expect(screen.getByText('¿Con qué grupos empiezas?')).toBeOnTheScreen();
    for (const title of suggested) expect(groupCard(title)).toBeChecked();
    for (const title of others) expect(groupCard(title)).not.toBeChecked();
    await press('Empezar con estos 3');
    expect(await starterParts(db)).toEqual([]);

    expect(await screen.findByText('Unos 5 minutos.')).toBeOnTheScreen();
    expect(await loadOnboardingDone(db)).toBe(false);
    await press('10', 'radio');
    expect(screen.getByText('Unos 3 minutos.')).toBeOnTheScreen();
    await press('Empezar');

    expect(await screen.findByText('session of 8')).toBeOnTheScreen();
    expect(await loadSessionSize(db)).toBe(10);
    expect((await starterParts(db)).map(({ part_id }) => part_id)).toEqual(
      pack.starterGroupIds.map((id) => `en:es/${pack.groups.find((group) => group.id === id)!.parts[0]!.id}`).sort(),
    );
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
    expect(screen.getByText('¿Cuánto por sesión?')).toBeOnTheScreen();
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
    await press('Sé algo. Haces una prueba corta para empezar en tu nivel.', 'radio');
    await press('Seguir');
    await press('onFromZero');
    expect(await screen.findByText('¿Con qué grupos empiezas?')).toBeOnTheScreen();
    expect(await loadStartLevel(db)).toBe('from-zero');
  });

  it('sends a returning learner to Cuenta', async () => {
    await show();
    await fireEvent.press(await screen.findByRole('button', { name: 'Ya tengo cuenta' }));
    expect(router.push).toHaveBeenCalledWith('/account');
  });

  it('is done once a returning learner signs in, but not for a session that was already there', async () => {
    mockClient = fakeClient;
    const db = await show();
    await screen.findByRole('button', { name: 'Ya tengo cuenta' });
    const learner = { user: { id: 'u1', email: 'someone@example.com' } };

    await act(async () => emit(learner));
    expect(await loadOnboardingDone(db)).toBe(false);

    await act(async () => emit(null));
    await act(async () => emit(learner));
    await waitFor(async () => expect(await loadOnboardingDone(db)).toBe(true));
  });

  it('lets the groups be changed, and says why a press did nothing', async () => {
    const db = await show((db) => saveStartLevel(db, 'from-zero', new Date()));
    await screen.findByText('¿Con qué grupos empiezas?');

    await fireEvent.press(groupCard(others[0]!));
    expect(screen.getByText('Ya tienes 3. Quita uno para elegir otro.')).toBeOnTheScreen();
    expect(groupCard(others[0]!)).not.toBeChecked();

    await fireEvent.press(groupCard(suggested[0]!));
    await press('Empezar con estos 3');
    expect(screen.getByText('Elige 3 grupos para seguir.')).toBeOnTheScreen();

    await fireEvent.press(groupCard(others[0]!));
    await press('Empezar con estos 3');
    await press('Empezar', 'button');
    await screen.findByText(/^session of/);
    const opened = (await starterParts(db)).map(({ part_id }) => part_id);
    const firstPart = (title: string) =>
      `en:es/${pack.groups.find((group) => group.title === title)!.parts[0]!.id}`;
    expect(opened).toContain(firstPart(others[0]!));
    expect(opened).not.toContain(firstPart(suggested[0]!));
    expect(opened).toHaveLength(3);
  });

  it('resumes after the level when it was already chosen, and goes back one step at a time', async () => {
    await show(async (db) => {
      await saveStartLevel(db, 'know-some', new Date());
      await saveStartingGroupIds(db, pack.starterGroupIds.map((id) => `en:es/${id}`), new Date());
    });
    expect(await screen.findByText('¿Cuánto por sesión?')).toBeOnTheScreen();

    let handled: boolean | null | undefined;
    await act(async () => {
      handled = pressBack();
    });
    expect(handled).toBe(true);
    expect(screen.getByText('¿Con qué grupos empiezas?')).toBeOnTheScreen();
    for (const title of suggested) expect(groupCard(title)).toBeChecked();

    await act(async () => {
      handled = pressBack();
    });
    expect(screen.getByRole('radio', { name: /^Sé algo/ })).toBeChecked();

    await press('Atrás');
    expect(screen.getByRole('button', { name: 'Ya tengo cuenta' })).toBeOnTheScreen();
    // On the first step Android's back is left alone.
    await act(async () => {
      handled = pressBack();
    });
    expect(handled).toBe(false);
  });
});
