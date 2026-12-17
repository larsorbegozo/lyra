import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { createDeck, listDecks } from '@/data/deck-repository';
import { migrate } from '@/data/migrate';
import { savePremiumUntil } from '@/data/premium';
import { createTestDatabase } from '@/data/test-database';
import { useAuthSession } from '@/features/auth/use-auth-session';
import type { AuthSession } from '@/features/auth/use-auth-session';
import { useSupabaseClient } from '@/features/auth/use-supabase-client';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { DecksScreen } from './decks-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('@/features/auth/use-auth-session', () => ({ useAuthSession: jest.fn() }));
jest.mock('@/features/auth/use-supabase-client', () => ({ useSupabaseClient: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { back: jest.fn(), push: jest.fn() },
    Redirect: () => null,
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});
jest.mock('expo-haptics', () => ({}));

const signedIn: AuthSession = { status: 'signedIn', email: 'learner@example.com', userId: 'a' };

/** A client signed in as `a` whose server answers with `premiumUntil`, or fails when there is none to reach. */
function client(premiumUntil: string | 'offline') {
  return {
    auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: 'a' } } } }) },
    from: () => ({
      select: () => ({
        maybeSingle: () =>
          Promise.resolve(
            premiumUntil === 'offline'
              ? { data: null, error: { message: 'offline' } }
              : { data: { premium_until: premiumUntil }, error: null },
          ),
      }),
    }),
  } as unknown as ReturnType<typeof useSupabaseClient>;
}

async function show(session: AuthSession, server: string | 'offline', remembered: Date | null = null, deck?: string) {
  const db = createTestDatabase();
  await migrate(db);
  if (deck) await createDeck(db, { name: deck, targetLanguage: 'en', learnerLanguage: 'es', newPerDay: 10 }, new Date());
  await savePremiumUntil(db, remembered, new Date());
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  jest.mocked(useAuthSession).mockReturnValue(session);
  jest.mocked(useSupabaseClient).mockReturnValue(client(server));
  await renderThemed(<DecksScreen />);
  return db;
}

const future = '2999-01-01T00:00:00.000Z';
const past = '2000-01-01T00:00:00.000Z';

describe('DecksScreen', () => {
  beforeEach(() => jest.spyOn(console, 'warn').mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  it('asks a signed-out learner to sign in', async () => {
    await show({ status: 'signedOut' }, 'offline');
    await fireEvent.press(await screen.findByRole('button', { name: 'Entrar' }));
    expect(router.push).toHaveBeenCalledWith('/account');
  });

  it('is locked for an account without Premium', async () => {
    await show(signedIn, past);
    expect(await screen.findByText('Mis mazos es Premium')).toBeOnTheScreen();
  });

  it('opens once the server says the account has Premium', async () => {
    await show(signedIn, future);
    expect(await screen.findByText('Todavía no tienes mazos')).toBeOnTheScreen();
  });

  it('stays open offline while the remembered date is ahead', async () => {
    await show(signedIn, 'offline', new Date(future));
    expect(await screen.findByText('Todavía no tienes mazos')).toBeOnTheScreen();
  });

  it('is locked offline once the remembered date has passed', async () => {
    await show(signedIn, 'offline', new Date(past));
    expect(await screen.findByText('Mis mazos es Premium')).toBeOnTheScreen();
  });

  it('lists the decks of a Premium learner', async () => {
    await show(signedIn, future, null, 'Viajes');
    await fireEvent.press(await screen.findByRole('button', { name: 'Viajes. 0 tarjetas' }));
    expect(router.push).toHaveBeenCalledWith(expect.objectContaining({ pathname: '/decks/deck' }));
  });

  it('lets a learner without Premium delete a deck, asking first', async () => {
    const db = await show(signedIn, past, null, 'Viajes');
    await fireEvent.press(await screen.findByRole('button', { name: 'Borrar «Viajes»' }));
    expect(await listDecks(db)).toHaveLength(1);
    await fireEvent.press(await screen.findByRole('button', { name: 'Sí, mandar a la papelera' }));
    await waitFor(async () => expect(await listDecks(db)).toEqual([]));
  });
});
