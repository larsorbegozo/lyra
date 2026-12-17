import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { LanguageSelect } from './language-select';

jest.mock('expo-haptics', () => ({}));

describe('LanguageSelect', () => {
  it('opens the languages, marks the chosen one, and closes on another', async () => {
    const onChange = jest.fn();
    await renderThemed(<LanguageSelect label="Idioma" value="en" onChange={onChange} />);
    expect(screen.queryByRole('radio', { name: 'Francés' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Idioma. Inglés' }));
    expect(screen.getByRole('radio', { name: 'Inglés' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Francés' }));
    expect(onChange).toHaveBeenCalledWith('fr');
    expect(screen.queryByRole('radio', { name: 'Francés' })).toBeNull();
  });
});
