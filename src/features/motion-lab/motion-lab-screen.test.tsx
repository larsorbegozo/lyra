import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';
import { duration } from '@/ui/theme';

import { MotionLabScreen } from './motion-lab-screen';

jest.mock('expo-router', () => ({ router: { back: jest.fn() }, useIsFocused: () => true }));

it('starts each preview from the app own values and resets to them', async () => {
  await renderThemed(<MotionLabScreen />);
  await fireEvent.press(screen.getByRole('radio', { name: 'Ejercicio' }));
  expect(screen.getByText(`${duration.exercise} ms`)).toBeOnTheScreen();

  await fireEvent.press(screen.getByLabelText('Más Duración'));
  expect(screen.getByText(`${duration.exercise + 20} ms`)).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Valores de la app' }));
  expect(screen.getByText(`${duration.exercise} ms`)).toBeOnTheScreen();
});

it('says the tab motion is native and offers no controls for it', async () => {
  await renderThemed(<MotionLabScreen />);
  await fireEvent.press(screen.getByRole('radio', { name: 'Pestañas' }));
  expect(screen.getByText(/Nativo/)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Repetir' })).toBeNull();
});
