import { Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { duration, ease } from '@/ui/theme';

import { SessionIntro } from './session-intro';
import type { SessionIntroInfo } from './session-intro';
import { REVIEW_SCENE } from './session-scenes';
import { StudySessionScreen } from './study-session-screen';
import type { SessionPlan } from './session-runner';

// The scene gives way slowly, an opacity fade that reduce motion keeps (§6), while the first exercise arrives under it.
const leave = FadeOut.duration(duration.slow).easing(Easing.bezier(...ease.exit)).reduceMotion(ReduceMotion.Never);

/**
 * A session that opens on its intro (design/DESIGN.md §14, Session intro) while it loads behind it, held: nothing is
 * asked or timed until the intro has gone. Without `intro` the session starts at once.
 */
export function IntroGate({ intro, plan }: { intro: SessionIntroInfo | null; plan: SessionPlan }) {
  const [showing, setShowing] = useState(intro !== null);
  const done = useCallback(() => setShowing(false), []);
  const group = intro?.group;
  useEffect(() => {
    if (!showing) return;
    const timer = setTimeout(done, group === REVIEW_SCENE ? duration.reviewIntro : duration.sessionIntro);
    return () => clearTimeout(timer);
  }, [showing, done, group]);
  return (
    <View style={styles.screen}>
      <View style={styles.screen} importantForAccessibility={showing ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={showing}>
        <StudySessionScreen plan={plan} held={showing} />
      </View>
      {showing && intro !== null && (
        <Animated.View exiting={leave} style={StyleSheet.absoluteFill}>
          <Stack.Screen options={{ headerShown: false }} />
          <SessionIntro {...intro} onDone={done} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
