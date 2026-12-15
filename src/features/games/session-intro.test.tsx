import { fireEvent, render, screen } from '@testing-library/react-native';

import { createI18n } from '@/i18n/create-i18n';

import { SessionIntro } from './session-intro';
import { REVIEW_SCENE } from './session-scenes';

jest.mock('expo-router', () => ({ useIsFocused: () => true }));

const i18n = createI18n('es');

describe('SessionIntro', () => {
  it('names the group and part, and goes on at a tap', async () => {
    const done = jest.fn();
    await render(<SessionIntro icon="heart" name="Cuerpo y salud" number="1" onDone={done} />);
    const card = screen.getByRole('button', { name: `Cuerpo y salud, ${i18n.t('group.partShort', { part: '1' })}` });
    await fireEvent.press(card);
    expect(done).toHaveBeenCalled();
  });

  it('shows the review nodes with the red book scene, without a part', async () => {
    const done = jest.fn();
    await render(<SessionIntro icon="clock" group={REVIEW_SCENE} name="Repaso" onDone={done} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Repaso' }));
    expect(done).toHaveBeenCalled();
  });

  it('shows a group with a scene on it, and goes on at a tap', async () => {
    const done = jest.fn();
    await render(<SessionIntro icon="apple" group="food" name="Comida y bebida" number="2" onDone={done} />);
    await fireEvent.press(screen.getByRole('button', { name: `Comida y bebida, ${i18n.t('group.partShort', { part: '2' })}` }));
    expect(done).toHaveBeenCalled();
  });
});
