import { fireEvent, screen } from '@testing-library/react-native';
import { openBrowserAsync } from 'expo-web-browser';

import { renderThemed } from '@/ui/render-themed';

import { AccountView } from './account-screen';
import { createTestAuth, ERRORS } from './test-auth';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));

jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => ({ type: 'opened' })) }));

const ACCEPT = 'Tengo 13 años o más y acepto los Términos de uso y la Política de privacidad.';
const onAccepted = jest.fn();

beforeEach(() => jest.clearAllMocks());

async function type(label: string, text: string) {
  await fireEvent.changeText(screen.getByLabelText(label), text);
}

async function tickTerms() {
  await fireEvent.press(screen.getByRole('checkbox', { name: ACCEPT }));
}

/** Ticks the box, types the address and asks for the code. */
async function askForCode(address: string) {
  await tickTerms();
  await type('Correo electrónico', address);
  await fireEvent.press(screen.getByText('Enviar código'));
}

describe('AccountView', () => {
  it('asks for an address and refuses one that is not an address, without spending an email', async () => {
    const { auth, sent } = createTestAuth();
    await renderThemed(<AccountView auth={auth} onAccepted={onAccepted} />);
    await type('Correo electrónico', 'ana');
    await fireEvent.press(screen.getByText('Enviar código'));
    expect(screen.getByText('Revisa el correo: no parece una dirección válida.')).toBeTruthy();
    expect(sent).toEqual([]);
  });

  it('takes the error away as soon as the address is corrected', async () => {
    const { auth } = createTestAuth();
    await renderThemed(<AccountView auth={auth} onAccepted={onAccepted} />);
    await type('Correo electrónico', 'ana');
    await fireEvent.press(screen.getByText('Enviar código'));
    expect(screen.getByText('Revisa el correo: no parece una dirección válida.')).toBeTruthy();
    await type('Correo electrónico', 'ana@');
    expect(screen.queryByText('Revisa el correo: no parece una dirección válida.')).toBeNull();
  });

  it('signs in with the emailed code, then signs out', async () => {
    const test = createTestAuth();
    await renderThemed(<AccountView auth={test.auth} onAccepted={onAccepted} />);

    await askForCode(' ana@example.com ');
    await screen.findByText('Enviamos un código de 6 dígitos a ana@example.com.');
    expect(test.sent).toEqual(['ana@example.com']);

    await type('Código', '12ab3456');
    await screen.findByText('Tu cuenta es ana@example.com.');
    expect(test.verified).toEqual([{ email: 'ana@example.com', token: '123456' }]);

    await fireEvent.press(screen.getByText('Cerrar sesión'));
    await screen.findByText('Guardar mi progreso');
  });

  it('says why a code did not work and lets the learner try again', async () => {
    const test = createTestAuth();
    await renderThemed(<AccountView auth={test.auth} onAccepted={onAccepted} />);
    await askForCode('ana@example.com');
    await screen.findByText('Revisa tu correo');

    test.failNext(ERRORS.expired);
    await type('Código', '123456');
    await screen.findByText('El código no es correcto o ya venció. Pide uno nuevo.');
    expect(screen.queryByText('Tu cuenta es ana@example.com.')).toBeNull();
    // The wrong code is cleared so the next one can be typed straight away.
    expect(screen.getByLabelText('Código').props.value).toBe('');
  });

  it('sends the code as soon as the sixth digit is typed', async () => {
    const test = createTestAuth();
    await renderThemed(<AccountView auth={test.auth} onAccepted={onAccepted} />);
    await askForCode('ana@example.com');
    await screen.findByText('Revisa tu correo');

    await type('Código', '12345');
    expect(test.verified).toEqual([]);
    await type('Código', '123456');
    await screen.findByText('Tu cuenta es ana@example.com.');
    expect(test.verified).toEqual([{ email: 'ana@example.com', token: '123456' }]);
  });

  it('checks the code from the button too', async () => {
    const test = createTestAuth();
    await renderThemed(<AccountView auth={test.auth} onAccepted={onAccepted} />);
    await askForCode('ana@example.com');
    await screen.findByText('Revisa tu correo');

    await type('Código', '12345');
    await fireEvent.press(screen.getByText('Entrar'));
    expect(screen.getByText('Escribe los 6 dígitos del código.')).toBeTruthy();
    expect(test.verified).toEqual([]);
  });

  it('explains a missing connection when asking for the code', async () => {
    const test = createTestAuth();
    await renderThemed(<AccountView auth={test.auth} onAccepted={onAccepted} />);
    test.failNext(ERRORS.offline);
    await askForCode('ana@example.com');
    await screen.findByText('No hay conexión. Conéctate a internet e inténtalo de nuevo.');
    expect(screen.getByLabelText('Correo electrónico').props.value).toBe('ana@example.com');
  });

  it('does not blame the connection when the server is the one that failed', async () => {
    const test = createTestAuth();
    await renderThemed(<AccountView auth={test.auth} onAccepted={onAccepted} />);
    test.failNext(ERRORS.serverTimeout);
    await askForCode('ana@example.com');
    await screen.findByText('No pudimos enviar el código ahora. Inténtalo de nuevo en un momento.');
  });

  it('makes the learner wait before asking for another code, and lets them change the address', async () => {
    const test = createTestAuth();
    await renderThemed(<AccountView auth={test.auth} onAccepted={onAccepted} />);
    await askForCode('ana@example.com');
    await screen.findByText('Reenviar código en 60 segundos');

    await fireEvent.press(screen.getByText('Reenviar código en 60 segundos'));
    expect(test.sent).toEqual(['ana@example.com']);

    await fireEvent.press(screen.getByText('Usar otro correo'));
    expect(await screen.findByLabelText('Correo electrónico')).toBeTruthy();
  });

  it('asks for no code, so stores no address, until the terms box is ticked', async () => {
    const { auth, sent } = createTestAuth();
    await renderThemed(<AccountView auth={auth} onAccepted={onAccepted} />);
    await type('Correo electrónico', 'ana@example.com');
    await fireEvent.press(screen.getByText('Enviar código'));
    expect(screen.getByText('Para crear tu cuenta o entrar, marca la casilla.')).toBeTruthy();
    expect(sent).toEqual([]);

    await tickTerms();
    expect(screen.queryByText('Para crear tu cuenta o entrar, marca la casilla.')).toBeNull();
    await fireEvent.press(screen.getByText('Enviar código'));
    await screen.findByText('Revisa tu correo');
    expect(sent).toEqual(['ana@example.com']);
  });

  it('reports the acceptance for the account only once the code has worked', async () => {
    const test = createTestAuth();
    await renderThemed(<AccountView auth={test.auth} onAccepted={onAccepted} />);
    await askForCode('ana@example.com');
    await screen.findByText('Revisa tu correo');
    expect(onAccepted).not.toHaveBeenCalled();

    test.failNext(ERRORS.expired);
    await type('Código', '000000');
    await screen.findByText('El código no es correcto o ya venció. Pide uno nuevo.');
    expect(onAccepted).not.toHaveBeenCalled();

    await type('Código', '123456');
    await screen.findByText('Tu cuenta es ana@example.com.');
    expect(onAccepted).toHaveBeenCalledWith('user-1');
    expect(onAccepted).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['signed out', undefined],
    ['signed in', 'ana@example.com'],
  ])('opens the published legal pages while %s', async (_state, signedInAs) => {
    const { auth } = createTestAuth(signedInAs);
    await renderThemed(<AccountView auth={auth} onAccepted={onAccepted} />);
    await fireEvent.press(screen.getByText('Términos de uso'));
    await fireEvent.press(screen.getByText('Política de privacidad'));
    expect(jest.mocked(openBrowserAsync).mock.calls).toEqual([
      ['https://larsorbegozo.github.io/lyra-legal/es/terms.html'],
      ['https://larsorbegozo.github.io/lyra-legal/es/privacy.html'],
    ]);
  });
});
