import { Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { duration, ease } from '@/ui/theme';

import { SessionIntro } from './session-intro';
import type { SessionIntroInfo } from './session-intro';
import { REVIEW_SCENE } from './session-scenes';
import { StudySessionScreen } from './study-session-screen';
import type { SessionPlan } from './session-runner';

/** The scene gives way slowly, an opacity fade that reduce motion keeps (§6), while the first exercise arrives under it. */
const LEAVE = { duration: duration.slow, easing: Easing.bezier(...ease.exit) };

/**
 * A session that opens on its intro (design/DESIGN.md §14, Session intro) while it loads behind it, held: nothing is
 * asked or timed until the intro starts to leave. Without `intro` the session starts at once.
 */
export function IntroGate({ intro, plan }: { intro: SessionIntroInfo | null; plan: SessionPlan }) {
  // 'showing' holds the session; 'leaving' lets it go while the scene fades; 'gone' removes the scene.
  const [stage, setStage] = useState<'showing' | 'leaving' | 'gone'>(intro === null ? 'gone' : 'showing');
  const opacity = useSharedValue(1);
  const leave = useCallback(() => setStage((now) => (now === 'showing' ? 'leaving' : now)), []);
  const gone = useCallback(() => setStage('gone'), []);
  const group = intro?.group;
  useEffect(() => {
    if (stage !== 'showing') return;
    const timer = setTimeout(leave, group === REVIEW_SCENE ? duration.reviewIntro : duration.sessionIntro);
    return () => clearTimeout(timer);
  }, [stage, leave, group]);
  useEffect(() => {
    if (stage !== 'leaving') return;
    opacity.value = withTiming(0, LEAVE, (finished) => {
      if (finished) scheduleOnRN(gone);
    });
  }, [stage, opacity, gone]);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const covered = stage === 'showing';
  return (
    <View style={styles.screen}>
      <View style={styles.screen} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={covered}>
        <StudySessionScreen plan={plan} held={covered} />
      </View>
      {stage !== 'gone' && intro !== null && (
        <Animated.View style={[StyleSheet.absoluteFill, fade]} pointerEvents={covered ? 'auto' : 'none'}>
          <Stack.Screen options={{ headerShown: false }} />
          <SessionIntro {...intro} onDone={leave} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
