import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const REMINDER_STORAGE_KEY = 'bilek.dailyReminder';
const ANDROID_CHANNEL_ID = 'bilek-daily-reminder';

export interface ReminderSettings {
  enabled: boolean;
  hour: number;
  minute: number;
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: false,
  hour: 9,
  minute: 0,
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function formatReminderTime(hour: number, minute: number): string {
  const hh = hour < 10 ? `0${hour}` : String(hour);
  const mm = minute < 10 ? `0${minute}` : String(minute);
  return `${hh}:${mm}`;
}

export async function loadReminderSettings(): Promise<ReminderSettings> {
  try {
    const raw = await AsyncStorage.getItem(REMINDER_STORAGE_KEY);
    if (!raw) return DEFAULT_REMINDER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
    return {
      enabled: Boolean(parsed.enabled),
      hour:
        typeof parsed.hour === 'number' && parsed.hour >= 0 && parsed.hour <= 23
          ? parsed.hour
          : DEFAULT_REMINDER_SETTINGS.hour,
      minute:
        typeof parsed.minute === 'number' &&
        parsed.minute >= 0 &&
        parsed.minute <= 59
          ? parsed.minute
          : DEFAULT_REMINDER_SETTINGS.minute,
    };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}

async function saveReminderSettings(settings: ReminderSettings): Promise<void> {
  await AsyncStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(settings));
}

async function ensureAndroidChannel(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Bilek Daily Reminder',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    return true;
  } catch (error) {
    // Bazı Expo Go sürümlerinde setNotificationChannelAsync hata verirse
    // varsayılan kanal ile bildirim planlamaya devam et.
    console.warn('[notifications] setNotificationChannelAsync skipped:', error);
    return false;
  }
}

export async function scheduleDailyReminder(
  hour: number,
  minute: number,
  title: string,
  body: string
): Promise<{
  granted: boolean;
  unsupportedOnWeb?: boolean;
  settings: ReminderSettings;
}> {
  if (Platform.OS === 'web') {
    const disabled: ReminderSettings = { enabled: false, hour, minute };
    await saveReminderSettings(disabled);
    return { granted: false, unsupportedOnWeb: true, settings: disabled };
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;

  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }

  if (status !== 'granted') {
    const disabled: ReminderSettings = { enabled: false, hour, minute };
    await saveReminderSettings(disabled);
    return { granted: false, settings: disabled };
  }

  const channelReady = await ensureAndroidChannel();
  await Notifications.cancelAllScheduledNotificationsAsync();

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      ...(Platform.OS === 'android' && channelReady
        ? { channelId: ANDROID_CHANNEL_ID }
        : {}),
    },
  });

  const enabled: ReminderSettings = { enabled: true, hour, minute };
  await saveReminderSettings(enabled);
  return { granted: true, settings: enabled };
}

export async function disableDailyReminder(
  hour: number,
  minute: number
): Promise<ReminderSettings> {
  if (Platform.OS !== 'web') {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
  const disabled: ReminderSettings = { enabled: false, hour, minute };
  await saveReminderSettings(disabled);
  return disabled;
}
