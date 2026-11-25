import { fireEvent, screen } from '@testing-library/react-native';

import { CodeField } from './code-field';
import { renderThemed, schemes } from './render-themed';

describe('CodeField', () => {
  it.each(schemes)('draws one box per digit and shows what was typed (%s)', async (scheme) => {
    await renderThemed(<CodeField label="Código" value="12" onChangeText={jest.fn()} length={6} />, scheme);
    // The boxes are hidden from a screen reader: the input is the one field it reads.
    expect(screen.getByText('1', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('2', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByLabelText('Código').props.value).toBe('12');
  });

  it('keeps only digits and never more than its length', async () => {
    const onChangeText = jest.fn();
    await renderThemed(<CodeField label="Código" value="" onChangeText={onChangeText} length={6} />);
    await fireEvent.changeText(screen.getByLabelText('Código'), '12 3a4-56789');
    expect(onChangeText).toHaveBeenCalledWith('123456');
  });

  it('says what is wrong in words', async () => {
    await renderThemed(
      <CodeField label="Código" value="123456" onChangeText={jest.fn()} length={6} error="El código no es correcto." />,
    );
    expect(screen.getByText('El código no es correcto.')).toBeOnTheScreen();
  });
});
