import { screen } from '@testing-library/react-native';

import { achievements, questHistory } from '@/core/quests';
import { loadQuestFacts } from '@/data/quest-facts';
import { renderThemed } from '@/ui/render-themed';

import { AchievementsTab } from './achievements-tab';
import { QUEST_GAMES } from './quest-games';
import { sharedScheduler } from './shared-scheduler';
import { installedDatabase } from './test-quests';

jest.mock('expo-router', () => ({ useIsFocused: () => true }));

describe('AchievementsTab', () => {
  it('shows a locked medal per family to a new learner', async () => {
    const facts = await loadQuestFacts(await installedDatabase(), QUEST_GAMES);
    await renderThemed(<AchievementsTab shown achievements={achievements(questHistory(await sharedScheduler(), facts))} />);
    expect(screen.getAllByLabelText(/sin medalla/)).toHaveLength(5);
    expect(screen.getAllByText('0 / 50')).toHaveLength(2);
  });
});
