import { screen } from '@testing-library/react-native';

import { ProgressBar } from './progress-bar';
import { renderThemed } from './render-themed';

describe('ProgressBar', () => {
  it.each([
    [-0.5, 0],
    [0.42, 42],
    [1.7, 100],
  ])('clamps %p to %p%%', async (progress, now) => {
    await renderThemed(<ProgressBar progress={progress} tone="teal" accessibilityLabel="Paquete" />);
    expect(screen.getByRole('progressbar', { name: 'Paquete' })).toHaveAccessibilityValue({ now });
  });
});
