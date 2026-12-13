import { useLocalSearchParams } from 'expo-router';

import { StudySessionScreen } from './study-session-screen';

/** An Aprender session; `part` is the part picked at a crossroads of the path, when one was. */
export function AprenderScreen() {
  const { part } = useLocalSearchParams<{ part?: string }>();
  return <StudySessionScreen plan={{ kind: 'aprender', partId: part }} />;
}
