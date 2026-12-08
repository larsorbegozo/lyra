import { act } from '@testing-library/react-native';
import { use } from 'react';
import { View } from 'react-native';

import { ArrivalWait } from '@/ui/arrive';
import { renderThemed } from '@/ui/render-themed';
import { duration } from '@/ui/theme';

import { IN_PLACE, motionLayout, navigatorAnimation } from './screen-motion';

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

const open = () => renderThemed(motionLayout({ route: { name: 'profile' }, children: <View /> }));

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
    expect(motionLayout({ route: { name: '(tabs)' }, children })).toBe(children);
  });
});

describe('the entrances of a screen', () => {
  const waitOf = async (name: string) => {
    let seen: number | undefined;
    function Probe() {
      seen = use(ArrivalWait);
      return null;
    }
    await renderThemed(motionLayout({ route: { name }, children: <Probe /> }));
    return seen;
  };

  it('wait for a screen to arrive on a screen that opens over another, and not on the tabs', async () => {
    expect(await waitOf('profile')).toBe(duration.screenBlocks);
    expect(await waitOf('(tabs)')).toBe(0);
  });
});

describe('the navigator animation of a screen', () => {
  it('is none for a screen that moves itself in', () => {
    expect(navigatorAnimation({ name: 'stats' })).toBe('none');
    expect(navigatorAnimation({ name: 'group', params: { id: 'a' } })).toBe('none');
  });

  it('is a fade for sheets, the tabs and a screen that takes the place of another', () => {
    for (const name of ['languages', 'edit-profile', '(tabs)']) expect(navigatorAnimation({ name })).toBe('fade');
    expect(navigatorAnimation({ name: 'keys', params: IN_PLACE })).toBe('fade');
  });
});
