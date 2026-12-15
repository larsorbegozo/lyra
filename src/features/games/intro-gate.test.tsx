import { act, screen } from '@testing-library/react-native';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';
import { duration } from '@/ui/theme';

import { IntroGate } from './intro-gate';
import { REVIEW_SCENE } from './session-scenes';
import { StudySessionScreen } from './study-session-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-audio', () => ({
  useAudioPlayer: () => ({ replace: jest.fn(), play: jest.fn() }),
  useAudioPlayerStatus: () => ({ playing: false }),
}));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() }, Stack: { Screen: () => null }, useIsFocused: () => true }));

jest.setTimeout(30_000);

describe('IntroGate', () => {
  it('opens on the review scene, then lets the held session go on its own', async () => {
    const db = createTestDatabase();
    await migrate(db);
    await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
    await renderThemed(
      <IntroGate intro={{ icon: 'clock', group: REVIEW_SCENE, name: 'Repaso' }}>
        {(held) => <StudySessionScreen plan={{ kind: 'repaso', groupId: null }} held={held} />}
      </IntroGate>,
    );
    expect(screen.getByRole('button', { name: 'Repaso' })).toBeOnTheScreen();
    expect(screen.queryByText('Nada que repasar')).toBeNull();
    await act(() => new Promise((resolve) => setTimeout(resolve, duration.reviewIntro + 200)));
    // The session was held while its scene stood and is let go as the scene starts to leave (the fade itself is not run here).
    expect(screen.getByText('Nada que repasar')).toBeOnTheScreen();
  });
});
