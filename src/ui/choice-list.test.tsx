import { fireEvent, screen } from '@testing-library/react-native';

import { ChoiceList } from './choice-list';
import { renderThemed } from './render-themed';

const options = [
  { value: 'zero', label: 'Empiezo de cero' },
  { value: 'some', label: 'Sé algo', description: 'Pregunta antes de enseñar' },
] as const;

describe('ChoiceList', () => {
  it('starts with nothing chosen and reports the choice', async () => {
    const onChange = jest.fn();
    await renderThemed(<ChoiceList options={options} value={null} onChange={onChange} accessibilityLabel="Nivel" />);
    expect(screen.getByRole('radio', { name: 'Empiezo de cero' })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Sé algo. Pregunta antes de enseñar' }));
    expect(onChange).toHaveBeenCalledWith('some');
  });

  it('marks the chosen card', async () => {
    await renderThemed(<ChoiceList options={options} value="zero" onChange={jest.fn()} accessibilityLabel="Nivel" />);
    expect(screen.getByRole('radio', { name: 'Empiezo de cero' })).toBeChecked();
  });
});
