import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { IconButton } from './icon-button';
import { ProgressBar } from './progress-bar';
import { screenGutter, space } from './theme';

interface SessionHeaderProps {
  /** Items finished in this session. */
  done: number;
  /** Items in the session. */
  total: number;
  /** The session runner decides whether to confirm; answers already given are always kept. */
  onClose: () => void;
}

/** Top of a study session: close on the start side, progress of the session. No timer, ever (design/DESIGN.md §14). */
export function SessionHeader({ done, total, onClose }: SessionHeaderProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <IconButton icon="close" accessibilityLabel={t('session.close')} onPress={onClose} />
      <ProgressBar
        progress={total > 0 ? done / total : 0}
        tone="primary"
        glows
        accessibilityLabel={t('session.progress', { done, total })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // The close button's own 48dp box gives the visual gutter on its side; the bar ends at the screen gutter.
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s2, paddingStart: space.s2, paddingEnd: screenGutter },
});
