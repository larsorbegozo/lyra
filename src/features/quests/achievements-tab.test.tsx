import { screen } from '@testing-library/react-native';

import { achievements, questHistory } from '@/core/quests';
import { loadQuestFacts } from '@/data/quest-facts';
import type { SqlDatabase } from '@/data/sql-database';
import { renderThemed } from '@/ui/render-themed';

import { AchievementsTab } from './achievements-tab';
import { QUEST_GAMES } from './quest-games';
import { sharedScheduler } from './shared-scheduler';
import { installedDatabase, study } from './test-quests';

async function show(db: SqlDatabase) {
  const facts = await loadQuestFacts(db, QUEST_GAMES);
  await renderThemed(<AchievementsTab achievements={achievements(questHistory(await sharedScheduler(), facts))} />);
}

describe('AchievementsTab', () => {
  it('lists the whole catalog as still to get to a new learner', async () => {
    await show(await installedDatabase());
    expect(await screen.findByText('0 / 9')).toBeOnTheScreen();
    expect(screen.getAllByLabelText(/, \d+ de \d+$/)).toHaveLength(9);
  });

  it('shows what a finished session earned, with its day', async () => {
    const db = await installedDatabase();
    await study(db);
    await show(db);
    expect(await screen.findByLabelText(/^Primera sesión, conseguido el /)).toBeOnTheScreen();
    expect(screen.getByText('1 / 9')).toBeOnTheScreen();
    expect(screen.getByText(/^Conseguido el /)).toBeOnTheScreen();
  });
});
