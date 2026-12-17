import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { hasLanguageTitle } from '@/i18n/language-name';
import { Flag } from '@/ui/flag';
import { homeArt } from '@/ui/home-art';
import { languageArt } from '@/ui/language-art';
import { PressDown } from '@/ui/press-down';
import { languageRule, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import languages from '../../../content/deck-languages.json';

// The languages a deck can be in. Content: a new one is a line in the file, its name in i18n and, if it has one, a flag.
const OPTIONS = languages.flatMap(({ language, flag }) => (hasLanguageTitle(language) ? [{ language, flag }] : []));

export type DeckLanguage = (typeof OPTIONS)[number]['language'];

interface LanguageSelectProps {
  label: string;
  value: DeckLanguage | null;
  onChange: (language: DeckLanguage) => void;
}

/** One language of a deck: a field that opens a pop-up with the languages to pick from (design/DESIGN.md §14, Mis mazos). */
export function LanguageSelect({ label, value, onChange }: LanguageSelectProps) {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const chosen = OPTIONS.find((option) => option.language === value);
  const chosenName = chosen === undefined ? t('decks.form.choose') : t(`languageTitles.${chosen.language}`);

  return (
    <View style={styles.field}>
      <ThemedText variant="label" color="textMuted">
        {label}
      </ThemedText>
      <PressDown
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}. ${chosenName}`}
        accessibilityState={{ expanded: open }}
        surfaceStyle={() => [
          styles.row,
          styles.box,
          { minHeight: size.listRowMin, borderRadius: radius.lg, backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {chosen !== undefined && <Flag name={chosen.flag} />}
        <ThemedText variant="body" color={chosen === undefined ? 'textMuted' : 'text'} style={styles.name}>
          {chosenName}
        </ThemedText>
        <Image source={homeArt.wordsChevron.source} style={[homeArt.wordsChevron, styles.down]} />
      </PressDown>
      <Modal visible={open} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
        <View style={styles.screen}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('decks.back')}
            onPress={close}
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          />
          <View style={[styles.popup, { borderRadius: radius.xl, backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ThemedText variant="heading" accessibilityRole="header" style={styles.title}>
              {label}
            </ThemedText>
            <ScrollView accessibilityRole="radiogroup">
              {OPTIONS.map(({ language, flag }, index) => {
                const selected = language === value;
                const name = t(`languageTitles.${language}`);
                return (
                  <View key={language} style={index > 0 && styles.ruled}>
                  <PressDown
                    onPress={() => {
                      onChange(language);
                      close();
                    }}
                    accessibilityRole="radio"
                    accessibilityLabel={name}
                    accessibilityState={{ checked: selected }}
                    surfaceStyle={(pressed) => [
                      styles.row,
                      { minHeight: size.listRowMin, borderRadius: radius.lg, backgroundColor: selected || pressed ? colors.primarySoft : colors.surface },
                    ]}
                  >
                    <Flag name={flag} />
                    <ThemedText variant="bodyStrong" style={styles.name}>
                      {name}
                    </ThemedText>
                    {/* Never told apart by color alone. */}
                    {selected && <Image source={languageArt.selected} style={styles.check} />}
                  </PressDown>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.s1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s4, paddingVertical: space.s2 },
  box: { borderWidth: 1 },
  name: { flex: 1 },
  down: { transform: [{ rotate: '90deg' }] },
  screen: { flex: 1, justifyContent: 'center', paddingHorizontal: screenGutter, paddingVertical: space.s10 },
  popup: { maxHeight: '100%', borderWidth: 1, padding: space.s2 },
  title: { textAlign: 'center', paddingVertical: space.s3 },
  ruled: { borderTopWidth: 1, borderTopColor: languageRule },
  check: { width: 28, height: 28 },
});
