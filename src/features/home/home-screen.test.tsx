import { fireEvent, screen } from '@testing-library/react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

import { audioSource } from '@/data/audio-source';
import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { createI18n } from '@/i18n/create-i18n';
import { renderThemed } from '@/ui/render-themed';

import { HomeScreen } from './home-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-audio', () => ({ useAudioPlayer: jest.fn(), useAudioPlayerStatus: jest.fn() }));

const player = { replace: jest.fn(), play: jest.fn() };

beforeAll(() => {
  createI18n('es');
});

beforeEach(() => {
  player.replace.mockClear();
  player.play.mockClear();
  jest.mocked(useAudioPlayer).mockReturnValue(player as unknown as ReturnType<typeof useAudioPlayer>);
  jest.mocked(useAudioPlayerStatus).mockReturnValue({ playing: false } as ReturnType<typeof useAudioPlayerStatus>);
});

async function showInstalledPack() {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-02-01T09:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 123 });
  await renderThemed(<HomeScreen />);
}

describe('HomeScreen', () => {
  it('shows how many words are stored, the start-up time and the first words with their examples', async () => {
    const db = createTestDatabase();
    await migrate(db);
    await installPacks(db, BUNDLED_PACKS, new Date('2026-02-01T09:00:00.000Z'));
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 123 });
    const [first] = BUNDLED_PACKS[0]!.words;

    await renderThemed(<HomeScreen />);

    expect(await screen.findByText(`${BUNDLED_PACKS[0]!.words.length} palabras listas`)).toBeTruthy();
    expect(screen.getByText('Lista en 123 ms')).toBeTruthy();
    expect(screen.getByText(`${first!.term} = ${first!.translations.join(' / ')}`)).toBeTruthy();
    expect(screen.getByText(first!.example!)).toBeTruthy();
    expect(screen.getByText(first!.exampleTranslation!)).toBeTruthy();
  });

  it('plays the recording of a word and of its example sentence from the installed pack', async () => {
    await showInstalledPack();
    const [first] = BUNDLED_PACKS[0]!.words;
    const packId = 'en:es';

    await fireEvent.press(await screen.findByLabelText(`Escuchar «${first!.term}»`));
    expect(player.replace).toHaveBeenLastCalledWith(audioSource(packId, first!.audio!));
    expect(player.play).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText(`Escuchar la frase de «${first!.term}»`));
    expect(player.replace).toHaveBeenLastCalledWith(audioSource(packId, first!.exampleAudio!));
    expect(player.play).toHaveBeenCalledTimes(2);
  });
});
