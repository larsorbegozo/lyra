import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed, schemes } from './render-themed';
import { SessionHeader } from './session-header';

describe('SessionHeader', () => {
  it.each(schemes)('has a labeled close button and the session progress (%s)', async (scheme) => {
    const onClose = jest.fn();
    await renderThemed(<SessionHeader done={3} total={20} onClose={onClose} />, scheme);

    await fireEvent.press(screen.getByRole('button', { name: 'Salir de la sesión' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    const bar = screen.getByRole('progressbar', { name: '3 de 20' });
    expect(bar).toHaveAccessibilityValue({ min: 0, max: 100, now: 15 });
  });

  it('shows an empty bar for an empty session instead of dividing by zero', async () => {
    await renderThemed(<SessionHeader done={0} total={0} onClose={jest.fn()} />);
    expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: 0 });
  });
});
