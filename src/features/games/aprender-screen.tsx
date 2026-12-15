import { useLocalSearchParams } from 'expo-router';

import { IntroGate } from './intro-gate';
import { StudySessionScreen } from './study-session-screen';

/**
 * An Aprender session; `part` is the part picked at a crossroads of the path, when one was. Started from a node of the
 * path, it opens on that node's scene (`IntroGate`).
 */
export function AprenderScreen() {
  const { part, icon, group, name, number } = useLocalSearchParams<{
    part?: string;
    icon?: string;
    group?: string;
    name?: string;
    number?: string;
  }>();
  const intro = icon !== undefined && name !== undefined ? { icon, group, name, number } : null;
  return <IntroGate intro={intro}>{(held) => <StudySessionScreen plan={{ kind: 'aprender', partId: part }} held={held} />}</IntroGate>;
}
