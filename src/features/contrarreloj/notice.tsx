import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { LYRA_ART } from '@/features/lyra/lyra-art';
import { Button } from '@/ui/button';
import { MotionSprite } from '@/ui/motion-sprite';
import type { MotionArt } from '@/ui/motion-sprite';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { LYRA_CURIOUS } from './art';
import { MIN_RUN_WORDS } from './formats';

interface NoticeProps {
  art: MotionArt;
  title: string;
  body: string;
  action: string;
  onPress: () => void;
}

/** Why there is no run to play: Lyra over a card with the one way on. */
function Notice({ art, title, body, action, onPress }: NoticeProps) {
  const { radius, raised } = useTheme();
  return (
    <View style={styles.screen}>
      <MotionSprite {...art} width={LYRA_SIZE} style={styles.lyra} />
      <View style={[styles.card, { borderRadius: radius.lg }, raised?.panel]}>
        <ThemedText variant="heading" accessibilityRole="header" style={styles.centered}>
          {title}
        </ThemedText>
        <ThemedText variant="label" color="textMuted" style={styles.centered}>
          {body}
        </ThemedText>
        <View style={styles.action}>
          <Button variant="primary" label={action} onPress={onPress} />
        </View>
      </View>
    </View>
  );
}

/** Too few taught words to play: what it takes, and where to go for them. */
export function LockedNotice() {
  const { t } = useTranslation();
  return (
    <Notice
      art={LYRA_ART.reading}
      title={t('contrarreloj.lockedTitle')}
      body={t('contrarreloj.lockedBody', { total: MIN_RUN_WORDS })}
      action={t('contrarreloj.lockedAction')}
      onPress={() => router.dismissTo('/words')}
    />
  );
}

/** An answer could not be stored, which ends the run. */
export function UnsavedNotice() {
  const { t } = useTranslation();
  return (
    <Notice
      art={LYRA_CURIOUS}
      title={t('contrarreloj.unsavedTitle')}
      body={t('contrarreloj.unsavedBody')}
      action={t('study.back')}
      onPress={() => router.back()}
    />
  );
}

const LYRA_SIZE = 188;

const styles = StyleSheet.create({
  screen: { flexGrow: 1, justifyContent: 'center' },
  lyra: { alignSelf: 'center' },
  centered: { textAlign: 'center' },
  card: { gap: space.s2, padding: space.s5 },
  action: { marginTop: space.s3 },
});
