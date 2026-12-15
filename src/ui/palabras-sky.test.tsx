import { screen } from '@testing-library/react-native';

import { PalabrasSky } from './palabras-sky';
import { renderThemed } from './render-themed';

describe('PalabrasSky', () => {
  it('mounts the whole sky and hides it from screen readers', async () => {
    const { toJSON } = await renderThemed(<PalabrasSky />);
    expect(toJSON()).not.toBeNull();
    // Nothing in it is announced or pressable.
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryByLabelText(/./)).toBeNull();
  });
});
