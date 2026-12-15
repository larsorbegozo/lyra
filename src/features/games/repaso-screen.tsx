import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { IntroGate } from './intro-gate';
import { StudySessionScreen } from './study-session-screen';
import { REVIEW_SCENE } from './session-scenes';

/**
 * A Repaso (docs/ARCHITECTURE.md, Repaso): the taught words of the group named by `group`, or of every group without
 * one. It opens on the review's scene, the red book, like a review node of the path, then plays and ends like any session.
 */
export function RepasoScreen() {
  const { t } = useTranslation();
  const { group } = useLocalSearchParams<{ group?: string }>();
  const intro = { icon: 'clock', group: REVIEW_SCENE, name: t('camino.reviewTitle') };
  return <IntroGate intro={intro}>{(held) => <StudySessionScreen plan={{ kind: 'repaso', groupId: group ?? null }} held={held} />}</IntroGate>;
}
