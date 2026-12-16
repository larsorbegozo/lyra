import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { space, tabularNumbers, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { RUN_FORMAT_IDS, RUN_FORMATS } from './formats';
import type { RunFormatId } from './formats';

interface FormatListProps {
  value: RunFormatId | null;
  onChange: (value: RunFormatId) => void;
  /** The record on the clock being shown; null before the first finished run. */
  recordOf: (format: RunFormatId) => number | null;
}

/** The three formats of a run, each with what it asks and its record at the end of the row. */
export function FormatList({ value, onChange, recordOf }: FormatListProps) {
  const { t } = useTranslation();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('contrarreloj.format')} style={styles.list}>
      {RUN_FORMAT_IDS.map((id) => (
        <FormatRow key={id} id={id} record={recordOf(id)} selected={id === value} onPress={() => onChange(id)} />
      ))}
    </View>
  );
}

interface FormatRowProps {
  id: RunFormatId;
  record: number | null;
  selected: boolean;
  onPress: () => void;
}

function FormatRow({ id, record, selected, onPress }: FormatRowProps) {
  const { t, i18n } = useTranslation();
  const { colors, radius, size, raised } = useTheme();
  const title = t(RUN_FORMATS[id].title);
  const line = t(RUN_FORMATS[id].line);
  const score = record === null ? null : new Intl.NumberFormat(i18n.language).format(record);
  return (
    <PressDown
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={[title, line, score === null ? t('contrarreloj.noRecord') : t('contrarreloj.record', { score })].join('. ')}
      accessibilityState={{ checked: selected }}
      surfaceStyle={() => [styles.row, { minHeight: size.answerTileMinHeight, borderRadius: radius.lg }, raised?.[selected ? 'selected' : 'idle']]}
    >
      {/* The check, not only the fill, says which one is chosen. */}
      <View style={[styles.box, { borderRadius: radius.sm, borderColor: selected ? colors.text : colors.border, backgroundColor: selected ? colors.primary : colors.surfaceSunken }]}>
        {selected && <Icon name="check" color={colors.onPrimary} size={size.iconSm} />}
      </View>
      <View style={styles.text}>
        <ThemedText variant="bodyStrong">{title}</ThemedText>
        <ThemedText variant="caption" color="textMuted">
          {line}
        </ThemedText>
      </View>
      <View style={styles.record}>
        <ThemedText variant="bodyStrong" color={score === null ? 'textMuted' : 'starText'} style={tabularNumbers}>
          {score ?? '–'}
        </ThemedText>
        <ThemedText variant="caption" color={score === null ? 'textMuted' : 'starText'} style={styles.centered}>
          {t(score === null ? 'contrarreloj.noRecord' : 'contrarreloj.recordLabel')}
        </ThemedText>
      </View>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.s3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s3, paddingVertical: space.s3 },
  box: { width: space.s6, height: space.s6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: space.s1 },
  // Capped, so a long "no record" wraps instead of squeezing the format's name.
  record: { alignItems: 'center', maxWidth: '26%' },
  centered: { textAlign: 'center' },
});
