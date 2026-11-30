import { screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { PulseRings } from './pulse-rings';

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual<typeof import('react-native-reanimated')>('react-native-reanimated');
  return { __esModule: true, ...actual, default: actual.default, useReducedMotion: () => true };
});

const rings = () => screen.getAllByTestId('pulse-ring', { includeHiddenElements: true });

describe('PulseRings', () => {
  it('holds one still ring at half strength with reduce motion', async () => {
    await renderThemed(<PulseRings radius={24} color="white" />);
    expect(rings()[0]).toHaveStyle({ opacity: 0.5 });
    expect(rings()[1]).toHaveStyle({ opacity: 0 });
  });

  it('is hidden from screen readers', async () => {
    await renderThemed(<PulseRings radius={24} color="white" />);
    expect(screen.queryAllByTestId('pulse-ring')).toHaveLength(0);
    expect(rings()).toHaveLength(2);
  });
});
