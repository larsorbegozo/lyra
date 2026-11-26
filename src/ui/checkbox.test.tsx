import { fireEvent, screen } from '@testing-library/react-native';

import { Checkbox } from './checkbox';
import { renderThemed, schemes } from './render-themed';

describe('Checkbox', () => {
  it.each(schemes)('tells a screen reader whether it is ticked, and asks for the opposite on a tap (%s)', async (scheme) => {
    const onChange = jest.fn();
    await renderThemed(<Checkbox label="Acepto" checked={false} onChange={onChange} />, scheme);
    const box = screen.getByRole('checkbox', { name: 'Acepto' });
    expect(box).not.toBeChecked();
    await fireEvent.press(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('says what is wrong in words', async () => {
    await renderThemed(<Checkbox label="Acepto" checked={false} onChange={jest.fn()} error="Marca la casilla." />);
    expect(screen.getByText('Marca la casilla.')).toBeOnTheScreen();
  });
});
