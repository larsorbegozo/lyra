import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from './render-themed';
import { SegmentedControl } from './segmented-control';

const options = [
  { value: 10, label: '10' },
  { value: 20, label: '20' },
] as const;

describe('SegmentedControl', () => {
  it('marks the chosen segment and reports another one when it is pressed', async () => {
    const onChange = jest.fn();
    await renderThemed(<SegmentedControl options={options} value={20} onChange={onChange} accessibilityLabel="Ítems" />);
    expect(screen.getByRole('radio', { name: '20' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '10' })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: '10' }));
    expect(onChange).toHaveBeenCalledWith(10);
  });
});
