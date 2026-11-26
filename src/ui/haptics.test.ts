import { play, setHapticsEnabled } from './haptics';

jest.mock('expo-haptics', () => ({}));

describe('play', () => {
  it('does nothing while vibration is off', () => {
    const haptic = jest.fn(() => Promise.resolve());
    setHapticsEnabled(false);
    play(haptic);
    expect(haptic).not.toHaveBeenCalled();
    setHapticsEnabled(true);
    play(haptic);
    expect(haptic).toHaveBeenCalledTimes(1);
  });
});
