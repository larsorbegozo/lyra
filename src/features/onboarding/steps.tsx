import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import book from '../../../assets/onboarding/book.png';
import clock from '../../../assets/onboarding/clock.png';
import flag from '../../../assets/onboarding/flag.png';
import { estimateSessionMinutes, SESSION_SIZES } from '@/core/session';
import type { SessionSize, StartLevel } from '@/core/session';
import { hasLanguageName } from '@/i18n/language-name';
import { ChoiceList } from '@/ui/choice-list';
import { PressDown } from '@/ui/press-down';
import { size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

// What each onboarding step shows under its picture. The screen owns the choices and the buttons.

/** A step's title and the line under it. */
export function StepTitle({ title, note }: { title: string; note?: string }) {
  return (
    <View style={styles.titles}>
      <ThemedText variant="display" accessibilityRole="header" style={styles.centered}>
        {title}
      </ThemedText>
      {note !== undefined && (
        <ThemedText variant="body" color="textMuted" style={styles.centered}>
          {note}
        </ThemedText>
      )}
    </View>
  );
}

interface LevelChoiceProps {
  /** The only language there is to learn, or null when there is none or more than one. */
  language: string | null;
  value: StartLevel;
  onChange: (level: StartLevel) => void;
}

export function LevelChoice({ language, value, onChange }: LevelChoiceProps) {
  const { t } = useTranslation();
  return (
    <>
      <StepTitle
        title={t('onboarding.levelTitle')}
        note={language !== null && hasLanguageName(language) ? t('onboarding.learning', { language: t(`languages.${language}`) }) : undefined}
      />
      <ChoiceList
        options={[
          { value: 'from-zero', label: t('onboarding.fromZero'), description: t('onboarding.fromZeroDetail'), image: flag },
          { value: 'know-some', label: t('onboarding.knowSome'), description: t('onboarding.knowSomeDetail'), image: book },
        ]}
        value={value}
        onChange={onChange}
        accessibilityLabel={t('onboarding.levelTitle')}
      />
    </>
  );
}

export function SizeChoice({ value, onChange }: { value: SessionSize; onChange: (size: SessionSize) => void }) {
  const { t } = useTranslation();
  return (
    <>
      <StepTitle title={t('onboarding.sizeTitle')} note={t('onboarding.sizeIntro')} />
      <View accessibilityRole="radiogroup" accessibilityLabel={t('onboarding.sizeTitle')} style={styles.sizes}>
        {SESSION_SIZES.map((option) => (
          <SizeCard key={option} words={option} selected={option === value} onPress={() => onChange(option)} />
        ))}
      </View>
      <View style={styles.minutes}>
        <Image source={clock} style={styles.clock} />
        <ThemedText variant="body" color="textMuted" accessibilityLiveRegion="polite" style={styles.minutesText}>
          {t('onboarding.minutes', { count: estimateSessionMinutes(value) })}
        </ThemedText>
      </View>
    </>
  );
}

function SizeCard({ words, selected, onPress }: { words: number; selected: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  return (
    <PressDown
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={`${words} ${t('onboarding.words')}`}
      accessibilityState={{ checked: selected }}
      style={styles.size}
      surfaceStyle={() => [
        styles.sizeCard,
        {
          borderRadius: radius.lg,
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          // The chosen card is told by its thicker edge too, not by color alone.
          borderColor: selected ? colors.primary : colors.border,
          borderWidth: selected ? 4 : 2,
        },
      ]}
    >
      <ThemedText variant="wordHero">{words}</ThemedText>
      <ThemedText variant="body" color="textMuted">
        {t('onboarding.words')}
      </ThemedText>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  titles: { gap: space.s2 },
  centered: { textAlign: 'center' },
  sizes: { flexDirection: 'row', gap: space.s3 },
  size: { flex: 1 },
  sizeCard: { alignItems: 'center', justifyContent: 'center', paddingVertical: space.s6 },
  minutes: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space.s2 },
  clock: { width: size.iconSm, height: size.iconSm },
  minutesText: { flexShrink: 1 },
});
