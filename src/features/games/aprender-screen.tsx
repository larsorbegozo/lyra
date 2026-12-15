import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';

import { duration } from '@/ui/theme';

import { SessionIntro } from './session-intro';
import { REVIEW_SCENE } from './session-scenes';
import { StudySessionScreen } from './study-session-screen';

const leave = FadeOut.duration(duration.base);

/**
 * An Aprender session; `part` is the part picked at a crossroads of the path, when one was. Started from a node of the
 * path, it opens on that node's icon and name while the session loads behind it, held: nothing is asked or timed until
 * the intro has gone.
 */
export function AprenderScreen() {
  const { part, icon, group, name, number } = useLocalSearchParams<{
    part?: string;
    icon?: string;
    group?: string;
    name?: string;
    number?: string;
  }>();
  const [intro, setIntro] = useState(icon !== undefined && name !== undefined);
  const done = useCallback(() => setIntro(false), []);
  useEffect(() => {
    if (!intro) return;
    const timer = setTimeout(done, group === REVIEW_SCENE ? duration.reviewIntro : duration.sessionIntro);
    return () => clearTimeout(timer);
  }, [intro, done, group]);
  return (
    <View style={styles.screen}>
      <View style={styles.screen} importantForAccessibility={intro ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={intro}>
        <StudySessionScreen plan={{ kind: 'aprender', partId: part }} held={intro} />
      </View>
      {intro && icon !== undefined && name !== undefined && (
        <Animated.View exiting={leave} style={StyleSheet.absoluteFill}>
          <Stack.Screen options={{ headerShown: false }} />
          <SessionIntro icon={icon} group={group} name={name} number={number} onDone={done} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
