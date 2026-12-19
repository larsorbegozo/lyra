import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import star from '../../../assets/onboarding/star.png';
import { CaminoScene, sceneOf } from '@/features/camino/camino-scene';
import { StepTitle } from '@/features/onboarding/steps';
import { Button } from '@/ui/button';
import { GroupIcon } from '@/ui/group-icon';
import { StepFrame } from '@/ui/step-frame';
import { onboardingFade, size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { StartShown } from './start-shown';
import type { PlacementResult } from './use-placement-test';

/** The zone's scene, as high as Home draws it for this width. */
const SCENE_RATIO = 366 / 414;

/** The test's result: the start's zone, what it opened, and the start on the path. */
export function PlacementResultStep({ result, onContinue }: { result: PlacementResult; onContinue: () => void }) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const { startPart, opened, wordsToCheck, start } = result;
  const lines = [
    startPart === 0 ? t('placement.fromStart') : opened > 0 ? t('placement.opened', { count: opened }) : t('placement.nothingNew'),
    ...(wordsToCheck > 0 ? [t('placement.toCheck', { count: wordsToCheck })] : []),
  ];
  return (
    <StepFrame
      header={
        <View style={[styles.scene, { height: Math.min(width * SCENE_RATIO, height * 0.4) }]}>
          <CaminoScene zone={start?.zone ?? 0} width={width} />
          <View style={[styles.fade, { experimental_backgroundImage: onboardingFade }]} />
        </View>
      }
      actions={<Button variant="primary" large label={t('placement.continue')} onPress={onContinue} />}
    >
      <StepTitle title={t('placement.done')} note={lines.join(' ')} />
      {start !== null && <StartCard start={start} />}
    </StepFrame>
  );
}

function StartCard({ start }: { start: StartShown }) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const title = t('placement.startTitle', {
    zone: t(sceneOf(start.zone).name),
    part: t('camino.partTitle', { group: start.groupTitle, number: start.number }),
  });
  return (
    <View
      accessible
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg }]}
    >
      <ThemedText variant="label" color="starText">
        {t('placement.startPoint')}
      </ThemedText>
      <ThemedText variant="heading" style={styles.centered}>
        {title}
      </ThemedText>
      <View style={styles.row}>
        {start.around.map((part) => (
          <View
            key={part.id}
            style={[
              styles.node,
              part.start && styles.startNode,
              { borderRadius: radius.pill, backgroundColor: part.start ? colors.starText : colors.primarySoft },
            ]}
          >
            {part.start ? <Image source={star} style={styles.star} /> : <GroupIcon name={part.icon} color={colors.text} size={size.iconSm} />}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { overflow: 'hidden' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '20%' },
  card: { alignItems: 'center', gap: space.s2, padding: space.s4, borderWidth: 2 },
  centered: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s4, marginTop: space.s2 },
  node: { width: space.s8, height: space.s8, alignItems: 'center', justifyContent: 'center' },
  startNode: { width: space.s9, height: space.s9 },
  star: { width: size.iconMd, height: size.iconMd },
});
