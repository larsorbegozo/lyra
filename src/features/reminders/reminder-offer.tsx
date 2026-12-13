import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  loadReminderOfferSeen,
  loadReminderSettings,
  saveReminderEnabled,
  saveReminderOfferSeen,
} from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { Button } from '@/ui/button';
import { MotionSprite } from '@/ui/motion-sprite';
import { PACK_ICONS } from '@/ui/pack-icons';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { remindersSupported, requestNotificationPermission } from './notifications';
import { requestReminders } from './request-reminders';

/** Whether to offer now. Showing it is what uses up the one time, so leaving the screen ends it like any answer. */
async function takeOffer(db: SqlDatabase): Promise<boolean> {
  if (!remindersSupported || (await loadReminderOfferSeen(db))) return false;
  if ((await loadReminderSettings(db)).enabled) return false;
  await saveReminderOfferSeen(db, new Date());
  return true;
}

const ICON_SIZE = 40;

/** "¿Te recuerdo cada día?", once, on the session results (design/DESIGN.md §14). */
export function ReminderOffer({ db, onChange }: { db: SqlDatabase; onChange?: (shown: boolean) => void }) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    takeOffer(db).then(setShown, (error: unknown) => console.error('The reminder could not be offered.', error));
  }, [db]);
  useEffect(() => onChange?.(shown), [shown, onChange]);

  if (!shown) return null;

  const accept = async () => {
    setShown(false);
    if (!(await requestNotificationPermission(t('reminder.channel')))) return;
    await saveReminderEnabled(db, true, new Date());
    requestReminders();
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.xl }]}>
      <MotionSprite {...PACK_ICONS.bell} width={ICON_SIZE} style={styles.bell} />
      <ThemedText variant="bodyStrong" style={styles.centered}>
        {t('reminder.offerTitle')}
      </ThemedText>
      <ThemedText variant="caption" color="textMuted" style={styles.centered}>
        {t('reminder.offerNote')}
      </ThemedText>
      <Button
        variant="secondary"
        label={t('reminder.offerYes')}
        onPress={() => {
          accept().catch((error: unknown) => console.error('The reminder could not be turned on.', error));
        }}
      />
      <Button variant="ghost" label={t('reminder.offerNo')} onPress={() => setShown(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.s2, padding: space.s4, borderWidth: 1 },
  centered: { textAlign: 'center' },
  bell: { alignSelf: 'center' },
});
