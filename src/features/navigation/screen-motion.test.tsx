import { act } from '@testing-library/react-native';
import { router, Stack, type Href } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';
import { use } from 'react';
import { Text } from 'react-native';

import { ArrivalWait } from '@/ui/arrive';
import { duration, ThemeProvider } from '@/ui/theme';

import { IN_PLACE, movingScreen, navigatorAnimation } from './screen-motion';

const Root = () => (
  <ThemeProvider>
    <Stack screenOptions={{ presentation: 'transparentModal', animation: 'none' }} />
  </ThemeProvider>
);

const Home = () => <Text>{`home ${use(ArrivalWait)}`}</Text>;
const Other = () => <Text>{`other ${use(ArrivalWait)}`}</Text>;

const Third = () => <Text>{`third`}</Text>;

const open = async () => {
  const route = (Screen: () => ReturnType<typeof Other>) => movingScreen(Screen) as () => ReturnType<typeof Other>;
  await renderRouter({ _layout: Root, index: Home, other: route(Other), third: route(Third) });
  await act(async () => router.push('/other' as Href));
  await act(async () => {
    jest.runAllTimers();
  });
};

describe('a screen that opens over another', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  // With the real router: it holds a screen only for a hook called from inside it, which a mock cannot show.
  it('stays on the stack while it moves out, and is removed after', async () => {
    await open();
    await act(async () => router.back());
    expect(screen.queryByText(/other/)).not.toBeNull();
    await act(async () => {
      jest.runAllTimers();
    });
    expect(screen.queryByText(/other/)).toBeNull();
  });

  it('is replaced at once, as a screen opened with replace does', async () => {
    await open();
    await act(async () => router.replace('/third' as Href));
    expect(screen.getByText('third')).toBeTruthy();
    expect(screen.queryByText(/other/)).toBeNull();
  });

  it('makes its entrances wait for it, unlike the screen at the bottom', async () => {
    await open();
    expect(screen.getByText(`other ${duration.screenBlocks}`, { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('home 0', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('the navigator animation of a screen', () => {
  it('is none for a screen that moves itself in', () => {
    expect(navigatorAnimation({ name: 'stats' })).toBe('none');
    expect(navigatorAnimation({ name: 'group', params: { id: 'a' } })).toBe('none');
  });

  it('is a fade for sheets, the tabs and a screen that takes the place of another', () => {
    for (const name of ['languages', 'edit-profile', '(tabs)']) expect(navigatorAnimation({ name })).toBe('fade');
    expect(navigatorAnimation({ name: 'restoring', params: IN_PLACE })).toBe('fade');
  });
});
