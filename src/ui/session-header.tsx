import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { IconButton } from './icon-button';
import { ProgressBar } from './progress-bar';
import { screenGutter, space, tabularNumbers } from './theme';
import { ThemedText } from './themed-text';

interface SessionHeaderProps {
  /** Items finished in this session. */
  done: number;
  /** Items in the session. */
  total: number;
  /** The session runner decides whether to confirm; answers already given are always kept. */
  onClose: () => void;
  /** Writes "n/total" beside the bar; off where the total is only a ceiling (the placement test). */
  counted?: boolean;
}

/** Top of a study session: close on the start side, progress of the session. No timer, ever (design/DESIGN.md §14). */
export function SessionHeader({ done, total, onClose, counted = true }: SessionHeaderProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <IconButton icon="close" accessibilityLabel={t('session.close')} onPress={onClose} />
      <ProgressBar
        progress={total > 0 ? done / total : 0}
        tone="primary"
        glows
        framed
        accessibilityLabel={t('session.progress', { done, total })}
      />
      {counted && (
        // The bar already says it to a screen reader.
        <ThemedText
          variant="bodyStrong"
          color="headword"
          style={tabularNumbers}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {t('session.count', { done, total })}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The close button's own 48dp box gives the visual gutter on its side; the bar ends at the screen gutter.
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s2, paddingStart: space.s2, paddingEnd: screenGutter },
});
