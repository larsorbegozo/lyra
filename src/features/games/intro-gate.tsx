import { Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Leaving } from '@/ui/ambient-video';
import { duration, ease } from '@/ui/theme';

import { SessionIntro } from './session-intro';
import type { SessionIntroInfo } from './session-intro';
import { sessionScene } from './session-scenes';

/** The scene gives way slowly, an opacity fade that reduce motion keeps (§6), while the first exercise arrives under it. */
const LEAVE = { duration: duration.slow, easing: Easing.bezier(...ease.exit) };

/**
 * A session or a run that opens on its intro (design/DESIGN.md §14, Session intro) while it loads behind it, held:
 * nothing is asked or timed until the intro starts to leave, or until it is gone when it is see-through (`overScene`),
 * since its icon would sit on top of what starts. `children` is told whether it is held. Without `intro` it starts at once.
 */
export function IntroGate({ intro, children }: { intro: SessionIntroInfo | null; children: (held: boolean) => ReactNode }) {
  // 'showing' holds what is behind; 'leaving' lets it go while the scene fades; 'gone' removes the scene.
  const [stage, setStage] = useState<'showing' | 'leaving' | 'gone'>(intro === null ? 'gone' : 'showing');
  const opacity = useSharedValue(1);
  const leave = useCallback(() => setStage((now) => (now === 'showing' ? 'leaving' : now)), []);
  const gone = useCallback(() => setStage('gone'), []);
  const group = intro?.group;
  useEffect(() => {
    if (stage !== 'showing') return;
    const timer = setTimeout(leave, sessionScene(group)?.introMs ?? duration.sessionIntro);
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
        {children(intro?.overScene ? stage !== 'gone' : covered)}
      </View>
      {stage !== 'gone' && intro !== null && (
        <Animated.View style={[StyleSheet.absoluteFill, fade]} pointerEvents={covered ? 'auto' : 'none'}>
          <Stack.Screen options={{ headerShown: false }} />
          <Leaving when={stage === 'leaving'}>
            <SessionIntro {...intro} onDone={leave} />
          </Leaving>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
