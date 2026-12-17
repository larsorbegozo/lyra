import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { LanguageGrid } from './language-grid';

jest.mock('expo-haptics', () => ({}));

describe('LanguageGrid', () => {
  it('marks the chosen language and reports another', async () => {
    const onChange = jest.fn();
    await renderThemed(<LanguageGrid label="Idioma" value="en" onChange={onChange} />);
    expect(screen.getByRole('radio', { name: 'Inglés' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Francés' }));
    expect(onChange).toHaveBeenCalledWith('fr');
  });
});
