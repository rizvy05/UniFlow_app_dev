import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';

import type { CalendarEvent } from '@/types/calendar';
import type { Reminder } from '@/types/reminder';
import { combineDateTime } from '@/utils/dateTime';

const CHANNEL_ID = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

class NotificationService {
  private channelReady = false;

  private async ensureChannel(): Promise<void> {
    if (Platform.OS !== 'android' || this.channelReady) return;
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Reminders',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#4F46E5',
    });
    this.channelReady = true;
  }

  async initialize(): Promise<boolean> {
    await this.ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    const granted =
      current.granted || current.ios?.status === IosAuthorizationStatus.PROVISIONAL;
    if (granted) return true;
    const result = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true },
    });
    return result.granted || result.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  }

  async hasPermission(): Promise<boolean> {
    const current = await Notifications.getPermissionsAsync();
    return (
      current.granted || current.ios?.status === IosAuthorizationStatus.PROVISIONAL
    );
  }

  async scheduleForReminder(reminder: Reminder): Promise<string | null> {
    if (reminder.isCompleted) return null;
    const granted = await this.initialize();
    if (!granted) return null;

    const [year, month, day] = reminder.date.split('-').map(Number);
    const [hours, minutes] = reminder.time.split(':').map(Number);
    const triggerDate = new Date(year, month - 1, day, hours, minutes, 0, 0);
    if (reminder.repeat === 'Never' && triggerDate <= new Date()) return null;

    let trigger: Notifications.NotificationTriggerInput;
    // Expo's repeating calendar triggers start at the next matching clock time and
    // cannot express a future start date. Schedule the first occurrence as a DATE
    // trigger in that case, rather than notifying the user before the chosen date.
    if (triggerDate > new Date() && reminder.repeat !== 'Never') {
      trigger = {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        channelId: CHANNEL_ID,
      };
    } else {
      switch (reminder.repeat) {
        case 'Daily':
          trigger = {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: hours,
            minute: minutes,
            channelId: CHANNEL_ID,
          };
          break;
        case 'Weekly':
          trigger = {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday: new Date(year, month - 1, day).getDay() + 1,
            hour: hours,
            minute: minutes,
            channelId: CHANNEL_ID,
          };
          break;
        case 'Monthly':
          trigger = {
            type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
            day,
            hour: hours,
            minute: minutes,
            channelId: CHANNEL_ID,
          };
          break;
        default:
          trigger = {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: triggerDate,
            channelId: CHANNEL_ID,
          };
      }
    }

    try {
      return await Notifications.scheduleNotificationAsync({
        content: {
          title: reminder.title,
          body:
            reminder.notes ||
            `${reminder.category || 'Reminder'} · ${reminder.date} ${reminder.time}`,
          data: { reminderId: reminder.id, url: '/reminders' },
          sound: true,
        },
        trigger,
      });
    } catch {
      return null;
    }
  }

  async scheduleForEvent(event: CalendarEvent, minutesBefore = 10): Promise<string | null> {
    if (!event.reminderEnabled) return null;
    const granted = await this.initialize();
    if (!granted) return null;

    const start = event.isAllDay
      ? combineDateTime(event.date, '09:00')
      : combineDateTime(event.date, event.startTime);
    const triggerDate = new Date(start.getTime() - minutesBefore * 60 * 1000);
    if (triggerDate <= new Date()) return null;

    try {
      return await Notifications.scheduleNotificationAsync({
        content: {
          title: event.title,
          body: event.description || `${event.category} · ${event.date}`,
          data: { eventId: event.id, url: '/calendar' },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
          channelId: CHANNEL_ID,
        },
      });
    } catch {
      return null;
    }
  }

  async cancel(identifier: string | null | undefined): Promise<void> {
    if (!identifier) return;
    try {
      await Notifications.cancelScheduledNotificationAsync(identifier);
    } catch {
      // Already removed or unavailable.
    }
  }

  async cancelAll(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
}

export const notificationService = new NotificationService();
