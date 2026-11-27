import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

// The only file that talks to expo-notifications. Local notifications only: nothing is registered with any server
// (docs/ARCHITECTURE.md, Daily reminder). Web has none of this.

const CHANNEL = 'reminders';

export const remindersSupported = Platform.OS !== 'web';

export async function hasNotificationPermission(): Promise<boolean> {
  return remindersSupported && (await Notifications.getPermissionsAsync()).granted;
}

/**
 * Asks the system for the permission and resolves to whether it is granted. The Android channel is made first: Android 13
 * shows the prompt only once one exists.
 */
export async function requestNotificationPermission(channelName: string): Promise<boolean> {
  if (!remindersSupported) return false;
  await ensureChannel(channelName);
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function ensureChannel(name: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, { name, importance: AndroidImportance.DEFAULT });
}

export interface PlannedNotification {
  at: Date;
  title: string;
  body: string;
}

/** Leaves exactly these notifications scheduled: whatever was waiting is cancelled first. */
export async function replaceScheduledNotifications(
  planned: readonly PlannedNotification[],
  channelName: string,
): Promise<void> {
  if (!remindersSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (planned.length === 0) return;
  await ensureChannel(channelName);
  for (const { at, title, body } of planned) {
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
  }
}
