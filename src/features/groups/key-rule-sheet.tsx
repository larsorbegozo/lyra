import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/ui/button';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { radius, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/**
 * The way to learn how a key is earned (design/DESIGN.md §9, "The keys screen"): a quiet row at the end of the screen
 * that opens a sheet from below with the rule. Nothing on the screen depends on having read it.
 */
export function KeyRule() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <PressDown accessibilityRole="button" onPress={() => setOpen(true)} surfaceStyle={() => styles.row}>
        <Icon name="info" color={colors.textMuted} />
        <ThemedText variant="label" color="textMuted">
          {t('keys.infoOpen')}
        </ThemedText>
      </PressDown>
      <RuleSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

function RuleSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // With reduce motion the sheet fades instead of sliding (design/DESIGN.md §6).
  const reduced = useReducedMotion();
  return (
    <Modal
      transparent
      visible={visible}
      animationType={reduced ? 'fade' : 'slide'}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable accessibilityLabel={t('keys.infoClose')} onPress={onClose} style={[styles.scrim, { backgroundColor: colors.scrim }]} />
      <View
        style={[
          styles.sheet,
          { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: insets.bottom + space.s4 },
        ]}
      >
        <ThemedText variant="heading" accessibilityRole="header">
          {t('keys.infoTitle')}
        </ThemedText>
        {(['infoKey', 'infoPart', 'infoWord', 'infoOpen2'] as const).map((line) => (
          <ThemedText key={line} variant="body">
            {t(`keys.${line}`)}
          </ThemedText>
        ))}
        <Button variant="primary" label={t('keys.infoClose')} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s2,
    minHeight: space.s9,
  },
  scrim: { flex: 1 },
  sheet: {
    gap: space.s3,
    paddingHorizontal: screenGutter,
    paddingTop: space.s5,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
  },
});
