import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { estimateSessionMinutes, SESSION_SIZES } from '@/core/session';
import type { SessionSize, StartLevel } from '@/core/session';
import type { StartingGroup } from '@/data/word-repository';
import { APP_NAME } from '@/ui/brand';
import { ChoiceList, MultiChoiceList } from '@/ui/choice-list';
import { MascotSlot } from '@/ui/mascot-slot';
import { NightSky } from '@/ui/night-sky';
import { SegmentedControl } from '@/ui/segmented-control';
import { size, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { hasLanguageName } from '@/i18n/language-name';

// What each onboarding step shows. The screen owns the choices and the buttons.

export function Welcome() {
  const { t } = useTranslation();
  return (
    <>
      <NightSky style={styles.sky}>
        <MascotSlot size="lg" />
      </NightSky>
      <ThemedText variant="display" accessibilityRole="header" style={styles.centered}>
        {APP_NAME}
      </ThemedText>
      <ThemedText variant="body" color="textMuted" style={styles.centered}>
        {t('onboarding.tagline')}
      </ThemedText>
    </>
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
      <ThemedText variant="title" accessibilityRole="header">
        {t('onboarding.levelTitle')}
      </ThemedText>
      {language !== null && hasLanguageName(language) && (
        <ThemedText variant="body" color="textMuted">
          {t('onboarding.learning', { language: t(`languages.${language}`) })}
        </ThemedText>
      )}
      <ChoiceList
        options={[
          { value: 'from-zero', label: t('onboarding.fromZero') },
          { value: 'know-some', label: t('onboarding.knowSome'), description: t('onboarding.knowSomeDetail') },
        ]}
        value={value}
        onChange={onChange}
        accessibilityLabel={t('onboarding.levelTitle')}
      />
    </>
  );
}

interface GroupsChoiceProps {
  groups: readonly StartingGroup[];
  /** How many to choose. */
  count: number;
  value: readonly string[];
  onToggle: (groupId: string) => void;
}

/**
 * Where to start (design/DESIGN.md §9): every group with its subtitle, and no word counts. The suggested ones come first,
 * so the preselected cards are the ones in view.
 */
export function GroupsChoice({ groups, count, value, onToggle }: GroupsChoiceProps) {
  const { t } = useTranslation();
  return (
    <>
      <ThemedText variant="title" accessibilityRole="header">
        {t('onboarding.groupsTitle')}
      </ThemedText>
      <ThemedText variant="body" color="textMuted">
        {t('onboarding.groupsIntro', { count })}
      </ThemedText>
      <MultiChoiceList
        options={[...groups.filter((g) => g.suggested), ...groups.filter((g) => !g.suggested)].map((group) => ({
          value: group.id,
          label: group.title,
          ...(group.subtitle === null ? {} : { description: group.subtitle }),
        }))}
        value={value}
        onToggle={onToggle}
        accessibilityLabel={t('onboarding.groupsTitle')}
      />
    </>
  );
}

export function SizeChoice({ value, onChange }: { value: SessionSize; onChange: (size: SessionSize) => void }) {
  const { t } = useTranslation();
  return (
    <>
      <ThemedText variant="title" accessibilityRole="header">
        {t('onboarding.sizeTitle')}
      </ThemedText>
      <ThemedText variant="body" color="textMuted">
        {t('onboarding.sizeIntro')}
      </ThemedText>
      <SegmentedControl
        options={SESSION_SIZES.map((option) => ({ value: option, label: String(option) }))}
        value={value}
        onChange={onChange}
        accessibilityLabel={t('onboarding.sizeTitle')}
      />
      <ThemedText variant="body" accessibilityLiveRegion="polite" style={styles.centered}>
        {t('onboarding.minutes', { count: estimateSessionMinutes(value) })}
      </ThemedText>
    </>
  );
}

const styles = StyleSheet.create({
  // Takes the room the text leaves, and never less than the mascot with some sky around it.
  sky: { flexGrow: 1, minHeight: size.mascotLg + space.s10 },
  centered: { textAlign: 'center' },
});
