import { useTranslation } from 'react-i18next';

import { DAILY_GOALS } from '@/core/stats';
import { THEME_CHOICES } from '@/data/settings-repository';
import type { Preferences } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { ReminderRows } from '@/features/reminders/reminder-rows';
import type { IconName } from '@/ui/icon';
import { RowGroup } from '@/ui/row-group';
import { SegmentedControl } from '@/ui/segmented-control';
import { SettingRow } from '@/ui/setting-row';
import { SwitchRow } from '@/ui/switch-row';
import type { CategoryColorKey } from '@/ui/theme';

import type { Choices, SettingsChoices } from './use-settings-choices';

const THEME_LABELS = {
  system: 'settings.themeSystem',
  light: 'settings.themeLight',
  dark: 'settings.themeDark',
} as const;

interface SwitchSetting {
  name: keyof Preferences;
  icon: IconName;
  tone: CategoryColorKey;
  title: 'settings.listening' | 'settings.sounds' | 'settings.haptics' | 'settings.newWordAudio';
  note: 'settings.listeningNote' | 'settings.soundsNote' | 'settings.hapticsNote' | 'settings.newWordAudioNote';
}

const STUDY_SWITCHES: readonly SwitchSetting[] = [
  { name: 'listeningGames', icon: 'headphones', tone: 'violet', title: 'settings.listening', note: 'settings.listeningNote' },
  { name: 'newWordAudio', icon: 'speaker', tone: 'teal', title: 'settings.newWordAudio', note: 'settings.newWordAudioNote' },
];

const LOOK_SWITCHES: readonly SwitchSetting[] = [
  { name: 'sounds', icon: 'note', tone: 'lime', title: 'settings.sounds', note: 'settings.soundsNote' },
  { name: 'haptics', icon: 'phone', tone: 'cocoa', title: 'settings.haptics', note: 'settings.hapticsNote' },
];

function Switches({ list, settings, choices }: { list: readonly SwitchSetting[]; settings: SettingsChoices; choices: Choices }) {
  const { t } = useTranslation();
  return list.map(({ name, icon, tone, title, note }) => (
    <SwitchRow
      key={name}
      icon={icon}
      tone={tone}
      title={t(title)}
      note={t(note)}
      on={choices.preferences[name]}
      onChange={(on) => settings.changeSwitch(name, on)}
    />
  ));
}

/** "Estudio" (design/DESIGN.md §14 Profile): the daily goal, the reminder and what plays while studying. */
export function StudyGroup({ db, settings }: { db: SqlDatabase; settings: SettingsChoices }) {
  const { t } = useTranslation();
  const { choices } = settings;
  return (
    <RowGroup title={t('profile.sectionStudy')}>
      {choices !== null && (
        <SettingRow
          icon="target"
          tone="amber"
          title={t('settings.goal')}
          note={t('settings.goalNote')}
          below={
            <SegmentedControl
              options={DAILY_GOALS.map((value) => ({
                value,
                label: String(value),
                accessibilityLabel: t('settings.goalOption', { count: value }),
              }))}
              value={choices.goal}
              onChange={settings.changeGoal}
              accessibilityLabel={t('settings.goal')}
            />
          }
        />
      )}
      <ReminderRows db={db} />
      {choices !== null && <Switches list={STUDY_SWITCHES} settings={settings} choices={choices} />}
    </RowGroup>
  );
}

/** "Apariencia y sonido": the theme, the sounds and the vibration. Choices for this phone only. */
export function LookGroup({ settings }: { settings: SettingsChoices }) {
  const { t } = useTranslation();
  const { choices } = settings;
  if (choices === null) return null;
  return (
    <RowGroup title={t('profile.sectionLook')}>
      <SettingRow
        icon="moon"
        tone="magenta"
        title={t('settings.theme')}
        note={t('settings.themeNote')}
        below={
          <SegmentedControl
            options={THEME_CHOICES.map((value) => ({ value, label: t(THEME_LABELS[value]) }))}
            value={choices.theme}
            onChange={settings.changeTheme}
            accessibilityLabel={t('settings.theme')}
          />
        }
      />
      <Switches list={LOOK_SWITCHES} settings={settings} choices={choices} />
    </RowGroup>
  );
}
