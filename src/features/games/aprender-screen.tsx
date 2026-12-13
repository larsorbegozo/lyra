import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { duration } from '@/ui/theme';

import { SessionIntro } from './session-intro';
import { StudySessionScreen } from './study-session-screen';

/**
 * An Aprender session; `part` is the part picked at a crossroads of the path, when one was. Started from a node of the
 * path, it opens on that node's icon and name. The session mounts after the intro, so no answer is timed behind it.
 */
export function AprenderScreen() {
  const { part, icon, name, number } = useLocalSearchParams<{ part?: string; icon?: string; name?: string; number?: string }>();
  const [intro, setIntro] = useState(name !== undefined);
  const done = useCallback(() => setIntro(false), []);
  useEffect(() => {
    if (!intro) return;
    const timer = setTimeout(done, duration.sessionIntro);
    return () => clearTimeout(timer);
  }, [intro, done]);
  if (intro && icon !== undefined && name !== undefined) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SessionIntro icon={icon} name={name} number={number} onDone={done} />
      </>
    );
  }
  return <StudySessionScreen plan={{ kind: 'aprender', partId: part }} />;
}
