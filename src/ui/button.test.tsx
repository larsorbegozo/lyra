import { fireEvent, screen } from '@testing-library/react-native';

import { Button } from './button';
import type { ButtonVariant } from './button';
import { renderThemed, schemes } from './render-themed';

const variants: readonly ButtonVariant[] = ['primary', 'secondary', 'ghost', 'danger'];

describe('Button', () => {
  it.each(schemes.flatMap((scheme) => variants.map((variant) => [scheme, variant] as const)))(
    'is an accessible button that reacts to taps (%s, %s)',
    async (scheme, variant) => {
      const onPress = jest.fn();
      await renderThemed(<Button variant={variant} label="Empezar" icon="speaker" onPress={onPress} />, scheme);
      await fireEvent.press(screen.getByRole('button', { name: 'Empezar' }));
      expect(onPress).toHaveBeenCalledTimes(1);
    },
  );

  it('ignores taps and says it is disabled when disabled', async () => {
    const onPress = jest.fn();
    await renderThemed(<Button variant="primary" label="Seguir" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Seguir' });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });

  it('never limits the label to one line, so long text and large fonts wrap instead of truncating', async () => {
    const long = 'Una etiqueta muy larga que no cabe en una sola línea del botón';
    await renderThemed(<Button variant="secondary" label={long} onPress={jest.fn()} />);
    expect(screen.getByText(long)).not.toHaveProp('numberOfLines');
  });
});
