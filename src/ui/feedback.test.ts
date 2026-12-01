import * as Audio from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { giveFeedback, setFeedbackEnabled } from './feedback';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success' },
  AndroidHaptics: { Confirm: 'confirm' },
}));
jest.mock('expo-audio', () => {
  const player = { seekTo: jest.fn(() => Promise.resolve()), play: jest.fn() };
  return { createAudioPlayer: jest.fn(() => player), player };
});

const { player } = Audio as unknown as { player: { play: jest.Mock } };
const settle = () => new Promise<void>((done) => setImmediate(() => done()));

beforeEach(() => {
  jest.clearAllMocks();
  setFeedbackEnabled({ haptics: true, sounds: true });
});

describe('giveFeedback', () => {
  it('is felt and heard', async () => {
    giveFeedback('correct');
    await settle();
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(player.play).toHaveBeenCalledTimes(1);
  });

  it('leaves out what the learner turned off', async () => {
    setFeedbackEnabled({ haptics: false, sounds: true });
    giveFeedback('wrong');
    await settle();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    expect(player.play).toHaveBeenCalledTimes(1);

    setFeedbackEnabled({ haptics: true, sounds: false });
    giveFeedback('milestone');
    await settle();
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(player.play).toHaveBeenCalledTimes(1);
  });

  it('stays quiet where a recording plays instead', async () => {
    giveFeedback('correct', { sound: false });
    await settle();
    expect(player.play).not.toHaveBeenCalled();
  });
});

describe('the success haptic', () => {
  const original = Platform.OS;
  afterEach(() => {
    Platform.OS = original;
  });

  it('is the success notification on iOS', async () => {
    Platform.OS = 'ios';
    giveFeedback('sessionComplete');
    await settle();
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  });

  it('is one confirm tick on Android, where the success notification is two pulses', async () => {
    Platform.OS = 'android';
    giveFeedback('sessionComplete');
    await settle();
    expect(Haptics.performAndroidHapticsAsync).toHaveBeenCalledWith('confirm');
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });

  it('is one firm tap where the confirm tick is not available', async () => {
    Platform.OS = 'android';
    jest.mocked(Haptics.performAndroidHapticsAsync).mockRejectedValueOnce(new Error('unsupported'));
    giveFeedback('milestone');
    await settle();
    expect(Haptics.impactAsync).toHaveBeenCalledWith('heavy');
  });
});
