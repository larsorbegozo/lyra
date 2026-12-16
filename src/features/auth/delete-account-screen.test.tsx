import { fireEvent, screen } from '@testing-library/react-native';

import { migrate } from '@/data/migrate';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { renderThemed } from '@/ui/render-themed';

import { DeleteAccountView } from './delete-account-screen';
import { createTestAuth, ERRORS } from './test-auth';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));

async function studiedDatabase(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await db.execAsync(`
    INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
      VALUES ('p', 'en', 'es', 1, 'Starter', '[]', '2026-01-01T00:00:00.000Z');
    INSERT INTO words (id, pack_id, term, translations) VALUES ('cat', 'p', 'cat', '["gato"]');
    INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms,
        answered_at, local_date, device_id, target_language, learner_language, pack_version)
      VALUES ('e1', 'cat', 'word-match', 'good', 1, 0, 900, '2026-01-02T10:00:00.000Z', '2026-01-02', 'device-a', 'en', 'es', 1);
    INSERT INTO event_uploads (event_id, uploaded_at) VALUES ('e1', '2026-01-02T11:00:00.000Z');
  `);
  return db;
}

async function count(db: SqlDatabase, table: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`, []);
  return row?.n ?? 0;
}

async function openCodeStep(test: ReturnType<typeof createTestAuth>, db: SqlDatabase, onFinished = jest.fn()) {
  await renderThemed(<DeleteAccountView client={test.client} db={db} onFinished={onFinished} />);
  await fireEvent.press(await screen.findByText('Enviar código'));
  await screen.findByText('Confirma con un código');
  return onFinished;
}

describe('DeleteAccountView', () => {
  it('asks for a code for the signed-in address, never creating an account, and deletes nothing yet', async () => {
    const test = createTestAuth('ana@example.com');
    const db = await studiedDatabase();
    await openCodeStep(test, db);
    expect(test.sent).toEqual(['ana@example.com']);
    expect(test.mayCreate).toEqual([false]);
    expect(test.deletions()).toBe(0);
  });

  it('tells the server it is asking to delete before the code is sent', async () => {
    const test = createTestAuth('ana@example.com');
    await openCodeStep(test, await studiedDatabase());
    expect(test.calls).toEqual(['request_account_deletion', 'send code']);
  });

  it('sends no code when the request could not be recorded', async () => {
    const test = createTestAuth('ana@example.com');
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    test.failNextDeletion({ code: '', message: 'Failed to fetch' }, 0, 'request_account_deletion');
    await renderThemed(<DeleteAccountView client={test.client} db={await studiedDatabase()} onFinished={jest.fn()} />);
    await fireEvent.press(await screen.findByText('Enviar código'));
    await screen.findByText('No hay conexión. Conéctate a internet e inténtalo de nuevo.');
    expect(test.sent).toEqual([]);
  });

  it('keeps the photo and the account when the server would refuse, and checks a new code next time', async () => {
    const test = createTestAuth('ana@example.com');
    await openCodeStep(test, await studiedDatabase());
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    test.failNextDeletion({ code: '42501', message: 'ask for a deletion code' }, 403, 'check_account_deletion');
    await fireEvent.changeText(screen.getByLabelText('Código'), '123456');
    await fireEvent.press(screen.getByText('Borrar cuenta'));
    await screen.findByText('El código no es correcto o ya venció. Pide uno nuevo.');
    expect(test.removedPhotos).toEqual([]);
    expect(test.deletions()).toBe(0);

    await fireEvent.changeText(screen.getByLabelText('Código'), '654321');
    await fireEvent.press(screen.getByText('Borrar cuenta'));
    await screen.findByText('Cuenta borrada');
    expect(test.verified.map((attempt) => attempt.token)).toEqual(['123456', '654321']);
  });

  it('does not delete when the sixth digit is typed, only when the button is pressed', async () => {
    const test = createTestAuth('ana@example.com');
    await openCodeStep(test, await studiedDatabase());
    await fireEvent.changeText(screen.getByLabelText('Código'), '123456');
    expect(test.verified).toEqual([]);
    expect(test.deletions()).toBe(0);
  });

  it('deletes the account, keeps the progress on the phone and forgets the sync marks', async () => {
    const test = createTestAuth('ana@example.com');
    const db = await studiedDatabase();
    const onFinished = await openCodeStep(test, db);
    await fireEvent.changeText(screen.getByLabelText('Código'), '123456');
    await fireEvent.press(screen.getByText('Borrar cuenta'));
    await screen.findByText('Cuenta borrada');
    expect(screen.getByText('Borramos tu cuenta y tus respuestas del servidor. Tu avance sigue en este teléfono.')).toBeTruthy();
    expect(test.verified).toEqual([{ email: 'ana@example.com', token: '123456' }]);
    expect(test.deletions()).toBe(1);
    expect(await count(db, 'review_events')).toBe(1);
    expect(await count(db, 'event_uploads')).toBe(0);

    await fireEvent.press(screen.getByText('Listo'));
    expect(onFinished).toHaveBeenCalled();
  });

  it('removes the account\'s photo from the server before deleting the account', async () => {
    const test = createTestAuth('ana@example.com');
    await openCodeStep(test, await studiedDatabase());
    await fireEvent.changeText(screen.getByLabelText('Código'), '123456');
    await fireEvent.press(screen.getByText('Borrar cuenta'));
    await screen.findByText('Cuenta borrada');
    expect(test.removedPhotos).toEqual(['user-1/avatar.jpg']);
    expect(test.deletions()).toBe(1);
  });

  it('does not delete the account while its photo cannot be removed, and tries again', async () => {
    const test = createTestAuth('ana@example.com');
    await openCodeStep(test, await studiedDatabase());
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    test.failNextPhotoRemoval('storage down');
    await fireEvent.changeText(screen.getByLabelText('Código'), '123456');
    await fireEvent.press(screen.getByText('Borrar cuenta'));
    await screen.findByText('Algo salió mal. Inténtalo de nuevo.');
    expect(test.deletions()).toBe(0);
    await fireEvent.press(screen.getByText('Borrar cuenta'));
    await screen.findByText('Cuenta borrada');
    expect(test.deletions()).toBe(1);
    // The code was used once: the retry did not ask for it again.
    expect(test.verified).toEqual([{ email: 'ana@example.com', token: '123456' }]);
  });

  it('erases the progress on the phone when the learner chose to', async () => {
    const test = createTestAuth('ana@example.com');
    const db = await studiedDatabase();
    await renderThemed(<DeleteAccountView client={test.client} db={db} onFinished={jest.fn()} />);
    await fireEvent.press(await screen.findByLabelText('Borrarlo'));
    expect(screen.getByText(/Este teléfono empieza de cero/)).toBeTruthy();
    await fireEvent.press(screen.getByText('Enviar código'));
    await screen.findByText('Confirma con un código');
    await fireEvent.changeText(screen.getByLabelText('Código'), '123456');
    await fireEvent.press(screen.getByText('Borrar cuenta'));
    await screen.findByText('Cuenta borrada');
    expect(screen.getByText('Borramos tu cuenta y tus respuestas del servidor, y este teléfono quedó como nuevo.')).toBeTruthy();
    expect(await count(db, 'review_events')).toBe(0);
  });

  it('asks for all the digits and deletes nothing without them', async () => {
    const test = createTestAuth('ana@example.com');
    await openCodeStep(test, await studiedDatabase());
    await fireEvent.changeText(screen.getByLabelText('Código'), '12345');
    await fireEvent.press(screen.getByText('Borrar cuenta'));
    expect(screen.getByText('Escribe los 6 dígitos del código.')).toBeTruthy();
    expect(test.verified).toEqual([]);
    expect(test.deletions()).toBe(0);
  });

  it('deletes nothing when the code is wrong, and clears it for the next try', async () => {
    const test = createTestAuth('ana@example.com');
    const db = await studiedDatabase();
    await openCodeStep(test, db);
    test.failNext(ERRORS.expired);
    await fireEvent.changeText(screen.getByLabelText('Código'), '123456');
    await fireEvent.press(screen.getByText('Borrar cuenta'));
    await screen.findByText('El código no es correcto o ya venció. Pide uno nuevo.');
    expect(test.deletions()).toBe(0);
    expect(screen.getByLabelText('Código').props.value).toBe('');
    expect(await count(db, 'event_uploads')).toBe(1);
  });

  it('leaves the phone alone and says so when the server could not delete the account', async () => {
    const test = createTestAuth('ana@example.com');
    const db = await studiedDatabase();
    await openCodeStep(test, db);
    test.failNextDeletion({ code: '', message: 'Failed to fetch' }, 0);
    await fireEvent.changeText(screen.getByLabelText('Código'), '123456');
    await fireEvent.press(screen.getByText('Borrar cuenta'));
    await screen.findByText('No hay conexión. Conéctate a internet e inténtalo de nuevo.');
    expect(screen.queryByText('Cuenta borrada')).toBeNull();
    expect(await count(db, 'event_uploads')).toBe(1);
  });

  it('finishes this phone without asking for another code when only the cleanup failed', async () => {
    const test = createTestAuth('ana@example.com');
    const db = await studiedDatabase();
    await openCodeStep(test, db);
    // The database refuses once: the server has already deleted the account by then.
    const real = db.execAsync.bind(db);
    let failures = 1;
    db.execAsync = async (sql) => {
      if (failures > 0 && sql.includes('event_uploads')) {
        failures -= 1;
        throw new Error('disk full');
      }
      return real(sql);
    };
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await fireEvent.changeText(screen.getByLabelText('Código'), '123456');
    await fireEvent.press(screen.getByText('Borrar cuenta'));
    await screen.findByText('Algo salió mal. Inténtalo de nuevo.');
    expect(test.deletions()).toBe(1);

    await fireEvent.press(screen.getByText('Borrar cuenta'));
    await screen.findByText('Cuenta borrada');
    expect(test.deletions()).toBe(1);
    expect(test.verified).toHaveLength(1);
    expect(await count(db, 'event_uploads')).toBe(0);
  });

  it('says there is nothing to delete when nobody is signed in', async () => {
    const test = createTestAuth();
    await renderThemed(<DeleteAccountView client={test.client} db={await studiedDatabase()} onFinished={jest.fn()} />);
    await screen.findByText('Inicia sesión para borrar tu cuenta.');
  });
});
