import { Linking } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DEFAULT_REMINDER_TIME, EARLIEST_CHOSEN_TIME, LATEST_CHOSEN_TIME, REMINDER_STEP } from '@/core/reminder';
import type { SqlDatabase } from '@/data/sql-database';
import { formatTime } from '@/features/vocabulary/format-date';
import { Button } from '@/ui/button';
import { profileArt } from '@/ui/profile-art';
import { SegmentedControl } from '@/ui/segmented-control';
import { SwitchRow } from '@/ui/switch-row';
import { ThemedText } from '@/ui/themed-text';
import { TimeStepper } from '@/ui/time-stepper';

import { remindersSupported } from './notifications';
import { useReminderSettings } from './use-reminder-settings';
import type { ReminderState } from './use-reminder-settings';

/**
 * The daily reminder as rows of Estudio in Perfil (design/DESIGN.md §14 Profile): its switch, and while it is on the time
 * under it. Nothing shows where the phone cannot schedule reminders.
 */
export function ReminderRows({ db }: { db: SqlDatabase }) {
  const { t } = useTranslation();
  const { state, blocked, failed, setOn, setTime } = useReminderSettings(db);
  if (!remindersSupported) return null;
  if (state === null) return failed ? <ThemedText variant="body">{t('reminder.failed')}</ThemedText> : null;
  const on = state.enabled && state.permitted;
  const extra = on || blocked || failed;

  return (
    <SwitchRow
      art={profileArt.reminder}
      title={t('reminder.switch')}
      note={t('reminder.switchNote')}
      on={on}
      onChange={setOn}
      below={
        extra ? (
          <>
            {on && <ReminderTime state={state} onChange={setTime} />}
            {blocked && (
              <>
                <ThemedText variant="body">{t('reminder.blocked')}</ThemedText>
                <Button variant="ghost" label={t('reminder.openSettings')} onPress={() => void Linking.openSettings()} />
              </>
            )}
            {failed && <ThemedText variant="body">{t('reminder.failed')}</ThemedText>}
          </>
        ) : undefined
      }
    />
  );
}

/** "Hora": the learned time, or one the learner moves. */
function ReminderTime({ state, onChange }: { state: ReminderState; onChange: (time: number | null) => void }) {
  const { t, i18n } = useTranslation();
  const { time, learnedTime } = state;
  const automaticTime = learnedTime ?? DEFAULT_REMINDER_TIME;
  const format = (minutes: number) => formatTime(i18n.language, minutes);

  return (
    <>
      <ThemedText variant="label">{t('reminder.time')}</ThemedText>
      <SegmentedControl
        options={[
          { value: 'automatic', label: t('reminder.automatic') },
          { value: 'chosen', label: t('reminder.chosen') },
        ]}
        value={time === null ? 'automatic' : 'chosen'}
        onChange={(mode) => onChange(mode === 'automatic' ? null : automaticTime)}
        accessibilityLabel={t('reminder.time')}
      />
      {time === null ? (
        <ThemedText variant="caption" color="textMuted">
          {t(learnedTime !== null ? 'reminder.learned' : 'reminder.notLearned', { time: format(automaticTime) })}
        </ThemedText>
      ) : (
        <TimeStepper
          label={format(time)}
          onEarlier={() => onChange(Math.max(EARLIEST_CHOSEN_TIME, time - REMINDER_STEP))}
          onLater={() => onChange(Math.min(LATEST_CHOSEN_TIME, time + REMINDER_STEP))}
          atEarliest={time <= EARLIEST_CHOSEN_TIME}
          atLatest={time >= LATEST_CHOSEN_TIME}
          earlierLabel={t('reminder.earlier')}
          laterLabel={t('reminder.later')}
        />
      )}
    </>
  );
}
