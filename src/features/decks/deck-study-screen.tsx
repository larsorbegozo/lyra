import { Redirect, useLocalSearchParams } from 'expo-router';

import { StudySessionScreen } from '@/features/games/study-session-screen';

import { decksEnabled } from './decks-enabled';
import { useAccess } from './use-access';

/** A study session over one of the learner's decks. Closed without Premium, like the rest of Mis mazos. */
export function DeckStudyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const access = useAccess();
  if (access === 'loading') return null;
  if (!decksEnabled || access !== 'open') return <Redirect href="/decks" />;
  return <StudySessionScreen plan={{ kind: 'deck', deckId: id }} />;
}
