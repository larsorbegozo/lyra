import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { hasLanguageTitle } from '@/i18n/language-name';
import { Flag } from '@/ui/flag';
import { languageArt } from '@/ui/language-art';
import { PressDown } from '@/ui/press-down';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import languages from '../../../content/deck-languages.json';

// The languages a deck can be in. Content: a new one is a line in the file, its name in i18n and, if it has one, a flag.
const OPTIONS = languages.flatMap(({ language, flag }) => (hasLanguageTitle(language) ? [{ language, flag }] : []));

export type DeckLanguage = (typeof OPTIONS)[number]['language'];

interface LanguageGridProps {
  label: string;
  value: DeckLanguage | null;
  onChange: (language: DeckLanguage) => void;
}

/** One language of a deck, chosen from a grid of flags (design/DESIGN.md §14, Mis mazos). */
export function LanguageGrid({ label, value, onChange }: LanguageGridProps) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  return (
    <View style={styles.field}>
      <ThemedText variant="heading" accessibilityRole="header">
        {label}
      </ThemedText>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.grid}>
        {OPTIONS.map(({ language, flag }) => {
          const selected = language === value;
          const name = t(`languageTitles.${language}`);
          return (
            <View key={language} style={styles.cell}>
              <PressDown
                onPress={() => onChange(language)}
                accessibilityRole="radio"
                accessibilityLabel={name}
                accessibilityState={{ checked: selected }}
                surfaceStyle={() => [
                  styles.tile,
                  {
                    borderRadius: radius.xl,
                    backgroundColor: selected ? colors.primarySoft : colors.surface,
                    borderColor: selected ? colors.primaryText : colors.border,
                  },
                ]}
              >
                <Flag name={flag} />
                <ThemedText variant="bodyStrong" color={selected ? 'text' : 'textMuted'} style={styles.name}>
                  {name}
                </ThemedText>
                {/* Never told apart by color alone. */}
                {selected && <Image source={languageArt.selected} style={styles.check} />}
              </PressDown>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.s2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -space.s1 },
  cell: { width: '50%', padding: space.s1 },
  tile: { alignItems: 'center', gap: space.s2, paddingVertical: space.s3, paddingHorizontal: space.s2, borderWidth: 2 },
  name: { textAlign: 'center' },
  check: { position: 'absolute', top: space.s1, end: space.s1, width: 24, height: 24 },
});
