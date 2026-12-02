import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { loadReminderSettings, saveReminderEnabled, saveReminderTime } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { createI18n } from '@/i18n/create-i18n';
import { renderThemed } from '@/ui/render-themed';

import { ReminderRows } from './reminder-rows';
import { ReminderOffer } from './reminder-offer';
import { scheduleReminders } from './schedule-reminders';

const permission = (granted: boolean) => {
  const answer = (async () => ({ granted })) as unknown as typeof Notifications.getPermissionsAsync;
  jest.mocked(Notifications.getPermissionsAsync).mockImplementation(answer);
  jest.mocked(Notifications.requestPermissionsAsync).mockImplementation(answer);
};

async function database(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  return db;
}

const scheduled = () => jest.mocked(Notifications.scheduleNotificationAsync).mock.calls.map(([request]) => request);

beforeEach(() => {
  jest.clearAllMocks();
  permission(false);
});

describe('scheduleReminders', () => {
  const { t } = createI18n('es');
  const noon = new Date(2026, 0, 7, 12, 0);

  it('schedules the coming week while the reminder is on and permitted', async () => {
    const db = await database();
    permission(true);
    await saveReminderEnabled(db, true, noon);
    await saveReminderTime(db, 19 * 60 + 30, noon);
    await scheduleReminders(db, t, noon);
    expect(scheduled()).toHaveLength(7);
    expect(scheduled()[0]).toMatchObject({
      content: { title: 'Lyra', body: 'Hay palabras nuevas esperándote.' },
      trigger: { date: new Date(2026, 0, 7, 19, 30) },
    });
  });

  /** Schedules as an Android phone would, and gives the channel the reminders were put on. */
  async function androidChannel() {
    const os = Platform.OS;
    Platform.OS = 'android';
    try {
      const db = await database();
      permission(true);
      await saveReminderEnabled(db, true, noon);
      await scheduleReminders(db, t, noon);
    } finally {
      Platform.OS = os;
    }
    expect(scheduled()).toHaveLength(7);
    return (scheduled()[0]!.trigger as { channelId?: string }).channelId;
  }

  it("uses Lyra's own Android channel", async () => {
    expect(await androidChannel()).toBe('reminders');
  });

  it('still schedules where the Android channel cannot be made', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.mocked(Notifications.setNotificationChannelAsync).mockRejectedValueOnce(new Error('NullPointerException'));
    expect(await androidChannel()).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('only cancels when the reminder is off or the permission is gone', async () => {
    const db = await database();
    permission(true);
    await scheduleReminders(db, t, noon);
    await saveReminderEnabled(db, true, noon);
    permission(false);
    await scheduleReminders(db, t, noon);
    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(2);
    expect(scheduled()).toEqual([]);
  });
});

describe('ReminderOffer', () => {
  it('is shown once, and turns the reminder on when the permission is granted', async () => {
    const db = await database();
    const first = await renderThemed(<ReminderOffer db={db} />);
    expect(await screen.findByText('¿Te recuerdo cada día?')).toBeOnTheScreen();
    permission(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Sí, recuérdame' }));
    await waitFor(async () => expect((await loadReminderSettings(db)).enabled).toBe(true));
    expect(screen.queryByText('¿Te recuerdo cada día?')).toBeNull();

    await first.unmount();
    await saveReminderEnabled(db, false, new Date());
    await renderThemed(<ReminderOffer db={db} />);
    expect(screen.queryByText('¿Te recuerdo cada día?')).toBeNull();
  });
});

describe('ReminderRows', () => {
  it('stays off and says why when the permission is refused', async () => {
    const db = await database();
    await renderThemed(<ReminderRows db={db} />);
    await fireEvent.press(await screen.findByRole('switch', { name: /Recordatorio diario/ }));
    expect(await screen.findByText('Las notificaciones están desactivadas para Lyra.')).toBeOnTheScreen();
    expect((await loadReminderSettings(db)).enabled).toBe(false);
  });

  it('offers the automatic time and lets a chosen one move in quarters of an hour', async () => {
    const db = await database();
    permission(true);
    await renderThemed(<ReminderRows db={db} />);
    await fireEvent.press(await screen.findByRole('switch', { name: /Recordatorio diario/ }));
    expect(await screen.findByText(/^Suena hacia las 20:00\.$/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('radio', { name: 'Elegir' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Después' }));
    await waitFor(async () => expect((await loadReminderSettings(db)).time).toBe(20 * 60 + 15));
  });
});
