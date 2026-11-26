import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { prepareAppDatabase } from '@/data/database';
import type { AppDatabase } from '@/data/database';
import { createI18n } from '@/i18n/create-i18n';

import { DatabaseProvider, useDatabase } from './database-provider';

jest.mock('@/data/database', () => ({ prepareAppDatabase: jest.fn() }));

const prepare = jest.mocked(prepareAppDatabase);

function StartupMs() {
  return <Text>{`ms:${useDatabase().startupMs}`}</Text>;
}

beforeAll(() => {
  createI18n('es');
});

describe('DatabaseProvider', () => {
  afterEach(() => jest.restoreAllMocks());

  it('shows the loading text, and no screen, until the database is ready', async () => {
    prepare.mockReturnValue(new Promise<AppDatabase>(() => {}));
    await render(
      <DatabaseProvider>
        <StartupMs />
      </DatabaseProvider>,
    );
    expect(screen.getByText('Preparando tus palabras…')).toBeTruthy();
    expect(screen.queryByText(/ms:/)).toBeNull();
  });

  it('renders its children with the database once ready', async () => {
    const db = { getFirstAsync: async () => null } as unknown as AppDatabase['db'];
    prepare.mockResolvedValue({ db, startupMs: 42 });
    await render(
      <DatabaseProvider>
        <StartupMs />
      </DatabaseProvider>,
    );
    expect(await screen.findByText('ms:42')).toBeTruthy();
  });

  it('tells the learner when the start fails, and logs why', async () => {
    const logged = jest.spyOn(console, 'error').mockImplementation(() => {});
    prepare.mockRejectedValue(new Error('disk full'));
    await render(
      <DatabaseProvider>
        <StartupMs />
      </DatabaseProvider>,
    );
    expect(await screen.findByText(/No se pudieron preparar tus palabras/)).toBeTruthy();
    expect(screen.queryByText(/ms:/)).toBeNull();
    expect(logged).toHaveBeenCalled();
  });
});

describe('useDatabase', () => {
  it('refuses to run outside the provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(render(<StartupMs />)).rejects.toThrow('inside DatabaseProvider');
  });
});
