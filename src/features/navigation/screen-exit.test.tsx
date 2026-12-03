import { act } from '@testing-library/react-native';
import { View } from 'react-native';

import { renderThemed } from '@/ui/render-themed';

import { exitLayout } from './exit-layout';

type Blocked = (options: { data: { action: { type: string } }; repeat: () => void }) => void;

let mockBlocked: Blocked = () => {};
const mockSetOptions = jest.fn();
let mockFocused = true;

jest.mock('expo-router', () => ({
  useNavigation: () => ({ setOptions: mockSetOptions, isFocused: () => mockFocused }),
  usePreventRemove: (_prevent: boolean, callback: Blocked) => {
    mockBlocked = callback;
  },
}));

const open = () => renderThemed(exitLayout({ route: { name: 'profile' }, children: <View /> }));

async function close(type: string, repeat: () => void) {
  await act(async () => {
    mockBlocked({ data: { action: { type } }, repeat });
  });
  await act(async () => {
    jest.runAllTimers();
  });
}

describe('closing a screen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockSetOptions.mockClear();
    mockFocused = true;
  });
  afterEach(() => jest.useRealTimers());

  it('moves the screen out and then removes it, with no navigator animation', async () => {
    await open();
    const repeat = jest.fn();
    await close('GO_BACK', repeat);
    expect(mockSetOptions).toHaveBeenCalledWith({ animation: 'none' });
    expect(repeat).toHaveBeenCalledTimes(1);
  });

  it('lets a replace go ahead as it is', async () => {
    await open();
    const repeat = jest.fn();
    await close('REPLACE', repeat);
    expect(mockSetOptions).not.toHaveBeenCalled();
    expect(repeat).toHaveBeenCalledTimes(1);
  });

  it('does not animate a screen that is under another', async () => {
    mockFocused = false;
    await open();
    const repeat = jest.fn();
    await close('POP', repeat);
    expect(mockSetOptions).not.toHaveBeenCalled();
    expect(repeat).toHaveBeenCalledTimes(1);
  });

  it('leaves the tabs alone', () => {
    const children = <View />;
    expect(exitLayout({ route: { name: '(tabs)' }, children })).toBe(children);
  });
});
