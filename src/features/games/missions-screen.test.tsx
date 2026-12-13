import { fireEvent, screen } from '@testing-library/react-native';

import type { Completed } from '@/core/quests';
import { renderThemed } from '@/ui/render-themed';

import { hasCompleted, MissionsScreen } from './missions-screen';

jest.mock('expo-router', () => ({ useIsFocused: () => true }));

const done = { progress: 1, target: 1, completedOn: '2026-01-06' };
const completed = (quests: number, achievements: number): Completed => ({
  quests: Array.from({ length: quests }, (_, i) => ({
    id: `q${i}`,
    metric: 'sessions' as const,
    period: i === 0 ? ('daily' as const) : ('weekly' as const),
    from: 0,
    ...done,
  })),
  achievements: Array.from({ length: achievements }, (_, i) => ({ id: `a${i}`, metric: 'sessions' as const, ...done })),
});

describe('hasCompleted', () => {
  it('is true only when something was completed', () => {
    expect(hasCompleted(null)).toBe(false);
    expect(hasCompleted(completed(0, 0))).toBe(false);
    expect(hasCompleted(completed(0, 1))).toBe(true);
  });
});

describe('MissionsScreen', () => {
  it('names a card for each quest, daily or weekly, and continues', async () => {
    const onContinue = jest.fn();
    await renderThemed(<MissionsScreen completed={completed(2, 0)} onContinue={onContinue} />);
    expect(screen.getByRole('header', { name: 'Misiones y logros' })).toBeOnTheScreen();
    expect(screen.getByText('Completaste 2 misiones.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Misión diaria. Termina 1 sesión')).toBeOnTheScreen();
    expect(screen.getByLabelText('Misión semanal. Termina 1 sesión')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));
    expect(onContinue).toHaveBeenCalled();
  });

  it('says how many of each were completed', async () => {
    await renderThemed(<MissionsScreen completed={completed(0, 1)} onContinue={jest.fn()} />);
    expect(screen.getByText('Completaste 1 logro.')).toBeOnTheScreen();
    await renderThemed(<MissionsScreen completed={completed(1, 2)} onContinue={jest.fn()} />);
    expect(screen.getByText('Completaste 1 misión y 2 logros.')).toBeOnTheScreen();
  });

  it('shows a bar filling only for a day\'s quest, not for a week\'s or an achievement', async () => {
    await renderThemed(<MissionsScreen completed={completed(2, 1)} onContinue={jest.fn()} />);
    expect(screen.getAllByRole('progressbar', { includeHiddenElements: true })).toHaveLength(1);
  });
});
