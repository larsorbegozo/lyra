import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { OtherAccountView } from './other-account-gate';

jest.mock('./leave-account', () => ({ takeOverPhone: jest.fn() }));

describe('OtherAccountView', () => {
  it('erases nothing until the learner confirms', async () => {
    const onTakeOver = jest.fn(async () => undefined);
    await renderThemed(<OtherAccountView onTakeOver={onTakeOver} onSignOut={async () => true} />);
    await fireEvent.press(screen.getByText('Borrar y usar esta cuenta'));
    expect(onTakeOver).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Borrar definitivamente'));
    expect(onTakeOver).toHaveBeenCalledTimes(1);
  });

  it('can sign out instead, touching nothing', async () => {
    const onTakeOver = jest.fn(async () => undefined);
    const onSignOut = jest.fn(async () => true);
    await renderThemed(<OtherAccountView onTakeOver={onTakeOver} onSignOut={onSignOut} />);
    await fireEvent.press(screen.getByText('Cerrar sesión'));
    expect(onSignOut).toHaveBeenCalledTimes(1);
    expect(onTakeOver).not.toHaveBeenCalled();
  });
});
