import { fireEvent, screen } from '@testing-library/react-native';

import { FilterChips } from './filter-chips';
import { renderThemed } from './render-themed';

const options = [
  { value: 'all', label: 'Todas' },
  { value: 'new', label: 'Nuevas' },
] as const;

describe('FilterChips', () => {
  it('marks the chosen chip and reports another one when it is pressed', async () => {
    const onChange = jest.fn();
    await renderThemed(<FilterChips options={options} value="all" onChange={onChange} accessibilityLabel="Filtrar" />);
    expect(screen.getByRole('radio', { name: 'Todas' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Nuevas' })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Nuevas' }));
    expect(onChange).toHaveBeenCalledWith('new');
  });
});
