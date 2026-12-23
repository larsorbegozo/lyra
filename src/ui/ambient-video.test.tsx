import { render } from '@testing-library/react-native';
import { useVideoPlayer } from 'expo-video';

import { AmbientVideo, Leaving } from './ambient-video';

jest.mock('expo-router', () => ({ useIsFocused: () => true }));

const view = (leaving: boolean) => (
  <Leaving when={leaving}>
    {/* A layer inside one that is leaving leaves with it. */}
    <Leaving when={false}>
      <AmbientVideo source={1} poster={2} />
    </Leaving>
  </Leaving>
);

describe('AmbientVideo', () => {
  beforeEach(() => jest.mocked(useVideoPlayer).mockClear());

  it('plays while its layer stays', async () => {
    await render(view(false));
    expect(useVideoPlayer).toHaveBeenCalled();
  });

  it('keeps only its still in a layer that is leaving', async () => {
    await render(view(true));
    expect(useVideoPlayer).not.toHaveBeenCalled();
  });
});
