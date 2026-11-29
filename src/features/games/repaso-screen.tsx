import { useLocalSearchParams } from 'expo-router';

import { StudySessionScreen } from './study-session-screen';

/**
 * A Repaso (docs/ARCHITECTURE.md, Repaso): the taught words of the group named by `group`, or of every group without
 * one. Played and ended like any session.
 */
export function RepasoScreen() {
  const { group } = useLocalSearchParams<{ group?: string }>();
  return <StudySessionScreen plan={{ kind: 'repaso', groupId: group ?? null }} />;
}
