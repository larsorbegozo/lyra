import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';

import { migrate } from '@/data/migrate';
import { loadProfile, saveProfile } from '@/data/settings-repository';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { squarePhotoFromUri } from './photo-resize';
import { ProfileEditScreen } from './profile-edit-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('./photo-resize', () => ({ squarePhotoFromUri: jest.fn() }));

async function show(saved?: { name: string; avatar: 'auto' | 'photo' | 'constellation-2'; photo?: string | null }) {
  const db = createTestDatabase();
  await migrate(db);
  if (saved) await saveProfile(db, saved, new Date('2026-02-01T09:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 42 });
  await renderThemed(<ProfileEditScreen />);
  return db;
}

describe('ProfileEditScreen', () => {
  beforeEach(() => {
    jest.mocked(router.back).mockClear();
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockReset();
    jest.mocked(squarePhotoFromUri).mockReset();
  });

  it('shows the saved choice: the initial first, selected, then the photo and the eight constellations', async () => {
    await show({ name: 'Lars', avatar: 'auto' });
    expect(await screen.findByRole('button', { name: 'Tu inicial' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Foto' })).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: /^Constelación \d$/ })).toHaveLength(8);
    expect(screen.getByDisplayValue('Lars')).toBeOnTheScreen();
    expect(screen.getByText('4 de 20')).toBeOnTheScreen();
  });

  it('saves the new name and avatar, and closes', async () => {
    const db = await show();
    await fireEvent.press(await screen.findByRole('button', { name: 'Constelación 2' }));
    expect(screen.getByRole('button', { name: 'Constelación 2' })).toBeSelected();
    await fireEvent.changeText(screen.getByLabelText('Nombre'), 'Ana');
    // Nothing is stored until "Guardar".
    expect(await loadProfile(db)).toEqual({ name: '', avatar: 'auto', photo: null });
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(await loadProfile(db)).toEqual({ name: 'Ana', avatar: 'constellation-2', photo: null });
  });

  it('drops the change when the sheet is closed by the scrim', async () => {
    const db = await show({ name: 'Lars', avatar: 'auto' });
    await fireEvent.changeText(await screen.findByLabelText('Nombre'), 'Otro');
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar sin guardar' }));
    expect(router.back).toHaveBeenCalled();
    expect(await loadProfile(db)).toEqual({ name: 'Lars', avatar: 'auto', photo: null });
  });

  describe('the photo', () => {
    const picked = { canceled: false, assets: [{ uri: 'file:///picked.jpg' }] } as ImagePicker.ImagePickerResult;

    it('opens the system picker from "Foto" when there is no photo yet, and previews what was chosen', async () => {
      jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(picked);
      jest.mocked(squarePhotoFromUri).mockResolvedValue('AAAA');
      await show({ name: 'Lars', avatar: 'auto' });
      await fireEvent.press(await screen.findByRole('button', { name: 'Foto' }));
      await waitFor(() => expect(screen.getByRole('button', { name: 'Foto' })).toBeSelected());
      expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
        expect.objectContaining({ allowsEditing: true, aspect: [1, 1] }),
      );
      expect(squarePhotoFromUri).toHaveBeenCalledWith('file:///picked.jpg');
      expect(screen.getByRole('button', { name: 'Cambiar foto' })).toBeOnTheScreen();
    });

    it('saves the photo with the avatar, and keeps it when another avatar is chosen', async () => {
      jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(picked);
      jest.mocked(squarePhotoFromUri).mockResolvedValue('AAAA');
      const db = await show({ name: 'Lars', avatar: 'auto' });
      await fireEvent.press(await screen.findByRole('button', { name: 'Foto' }));
      await waitFor(() => expect(screen.getByRole('button', { name: 'Foto' })).toBeSelected());
      await fireEvent.press(screen.getByRole('button', { name: 'Constelación 2' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
      await waitFor(() => expect(router.back).toHaveBeenCalled());
      expect(await loadProfile(db)).toEqual({ name: 'Lars', avatar: 'constellation-2', photo: 'AAAA' });
    });

    it('chooses the photo already there without opening the picker', async () => {
      await show({ name: 'Lars', avatar: 'auto', photo: 'AAAA' });
      await fireEvent.press(await screen.findByRole('button', { name: 'Foto' }));
      expect(screen.getByRole('button', { name: 'Foto' })).toBeSelected();
      expect(ImagePicker.launchImageLibraryAsync).not.toHaveBeenCalled();
    });

    it('picks another photo from "Cambiar foto"', async () => {
      jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(picked);
      jest.mocked(squarePhotoFromUri).mockResolvedValue('BBBB');
      const db = await show({ name: 'Lars', avatar: 'photo', photo: 'AAAA' });
      await fireEvent.press(await screen.findByRole('button', { name: 'Cambiar foto' }));
      await waitFor(() => expect(squarePhotoFromUri).toHaveBeenCalled());
      await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
      await waitFor(() => expect(router.back).toHaveBeenCalled());
      expect((await loadProfile(db)).photo).toBe('BBBB');
    });

    it('changes nothing when the picker is closed without a choice', async () => {
      jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({ canceled: true, assets: null });
      await show({ name: 'Lars', avatar: 'auto' });
      await fireEvent.press(await screen.findByRole('button', { name: 'Foto' }));
      await waitFor(() => expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalled());
      expect(screen.getByRole('button', { name: 'Tu inicial' })).toBeSelected();
      expect(squarePhotoFromUri).not.toHaveBeenCalled();
    });

    it('says so when the picture cannot be used, and keeps the avatar', async () => {
      jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(picked);
      jest.mocked(squarePhotoFromUri).mockRejectedValue(new Error('unreadable'));
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      await show({ name: 'Lars', avatar: 'auto' });
      await fireEvent.press(await screen.findByRole('button', { name: 'Foto' }));
      expect(await screen.findByText('No se pudo cargar esa foto. Prueba con otra.')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Tu inicial' })).toBeSelected();
    });
  });
});
