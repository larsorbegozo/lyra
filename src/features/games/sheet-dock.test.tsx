import { fireEvent, render, screen } from '@testing-library/react-native';
import { View } from 'react-native';

import { RevealBottomContext, SheetDock } from './sheet-dock';

describe('SheetDock', () => {
  it('asks the screen to show the sheet once it is laid out', async () => {
    const reveal = jest.fn();
    await render(
      <RevealBottomContext value={reveal}>
        <SheetDock>
          <View testID="sheet" />
        </SheetDock>
      </RevealBottomContext>,
    );
    expect(reveal).not.toHaveBeenCalled();

    await fireEvent(screen.getByTestId('sheet').parent!, 'layout');

    expect(reveal).toHaveBeenCalledTimes(1);
  });
});
