import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AppSettings } from '@/types/settings';
import type { ClassRoutine } from '@/types/class';
import type { CalendarEvent } from '@/types/calendar';
import type { Reminder } from '@/types/reminder';
import { DEFAULT_SETTINGS } from '@/types/settings';

/**
 * UniFlow Storage Layer
 *
 * AsyncStorage-based persistence with versioning and migration support.
 * All data is stored locally and works offline.
 */

const STORAGE_VERSION = 1;

const KEYS = {
  VERSION: '@uniflow:version',
  CLASSES: '@uniflow:classes',
  EVENTS: '@uniflow:events',
  REMINDERS: '@uniflow:reminders',
  SETTINGS: '@uniflow:settings',
} as const;

export type StoredData = {
  classes: ClassRoutine[];
  events: CalendarEvent[];
  reminders: Reminder[];
  settings: AppSettings;
};

/**
 * Generates a unique ID using timestamp + random component
 */
export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Current ISO timestamp
 */
export function nowISO(): string {
  return new Date().toISOString();
}

/**
 * Base storage service with JSON get/set helpers
 */
class StorageService {
  private async getItem<T>(key: string, fallback: T): Promise<T> {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  private async setItem<T>(key: string, value: T): Promise<void> {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  }

  async getVersion(): Promise<number> {
    return this.getItem(KEYS.VERSION, 0);
  }

  async setVersion(version: number): Promise<void> {
    await this.setItem(KEYS.VERSION, version);
  }

  // --- Classes ---
  async getClasses(): Promise<ClassRoutine[]> {
    return this.getItem(KEYS.CLASSES, []);
  }

  async saveClasses(classes: ClassRoutine[]): Promise<void> {
    await this.setItem(KEYS.CLASSES, classes);
  }

  // --- Events ---
  async getEvents(): Promise<CalendarEvent[]> {
    return this.getItem(KEYS.EVENTS, []);
  }

  async saveEvents(events: CalendarEvent[]): Promise<void> {
    await this.setItem(KEYS.EVENTS, events);
  }

  // --- Reminders ---
  async getReminders(): Promise<Reminder[]> {
    return this.getItem(KEYS.REMINDERS, []);
  }

  async saveReminders(reminders: Reminder[]): Promise<void> {
    await this.setItem(KEYS.REMINDERS, reminders);
  }

  // --- Settings ---
  async getSettings(): Promise<AppSettings> {
    return this.getItem(KEYS.SETTINGS, DEFAULT_SETTINGS);
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    await this.setItem(KEYS.SETTINGS, settings);
  }

  // --- Migration ---
  async migrate(): Promise<void> {
    const currentVersion = await this.getVersion();
    if (currentVersion >= STORAGE_VERSION) return;

    // Migration from version 0 to 1: ensure defaults exist
    if (currentVersion === 0) {
      const settings = await this.getSettings();
      if (!settings.displayName) {
        await this.saveSettings(settings);
      }
    }

    await this.setVersion(STORAGE_VERSION);
  }

  // --- Full data operations ---
  async loadAll(): Promise<StoredData> {
    await this.migrate();
    return {
      classes: await this.getClasses(),
      events: await this.getEvents(),
      reminders: await this.getReminders(),
      settings: await this.getSettings(),
    };
  }

  async resetAll(): Promise<void> {
    await AsyncStorage.multiRemove([
      KEYS.VERSION,
      KEYS.CLASSES,
      KEYS.EVENTS,
      KEYS.REMINDERS,
      KEYS.SETTINGS,
    ]);
    await this.setVersion(STORAGE_VERSION);
    await this.saveSettings(DEFAULT_SETTINGS);
  }

  async exportData(): Promise<string> {
    const data = await this.loadAll();
    const exportPayload = {
      version: STORAGE_VERSION,
      exportedAt: nowISO(),
      data,
    };
    return JSON.stringify(exportPayload, null, 2);
  }

  async importData(jsonString: string): Promise<StoredData> {
    let payload: unknown;
    try {
      payload = JSON.parse(jsonString);
    } catch {
      throw new Error('Invalid backup file: the JSON could not be read.');
    }

    if (!payload || typeof payload !== 'object' || !('data' in payload)) {
      throw new Error('Invalid backup file: missing data section.');
    }

    const backup = payload as { version?: unknown; data?: unknown };
    if (typeof backup.version === 'number' && backup.version > STORAGE_VERSION) {
      throw new Error('This backup was created by a newer version of UniFlow.');
    }
    if (!backup.data || typeof backup.data !== 'object') {
      throw new Error('Invalid backup file: data must be an object.');
    }

    const data = backup.data as Record<string, unknown>;
    const isRecord = (value: unknown): value is Record<string, unknown> =>
      !!value && typeof value === 'object' && !Array.isArray(value);
    const requireArray = (key: string): unknown[] => {
      const value = data[key];
      if (!Array.isArray(value)) {
        throw new Error(`Invalid backup file: "${key}" must be an array.`);
      }
      return value;
    };
    const requireString = (record: Record<string, unknown>, key: string, label: string) => {
      if (typeof record[key] !== 'string' || !(record[key] as string).trim()) {
        throw new Error(`Invalid backup file: ${label} is missing or invalid.`);
      }
    };

    const classesRaw = requireArray('classes');
    const eventsRaw = requireArray('events');
    const remindersRaw = requireArray('reminders');
    if (!isRecord(data.settings)) {
      throw new Error('Invalid backup file: settings must be an object.');
    }

    classesRaw.forEach((item, index) => {
      if (!isRecord(item)) throw new Error(`Invalid class record at position ${index + 1}.`);
      requireString(item, 'id', 'class ID');
      requireString(item, 'courseName', 'class course name');
      requireString(item, 'startTime', 'class start time');
      requireString(item, 'endTime', 'class end time');
      if (!Array.isArray(item.daysOfWeek) || !item.daysOfWeek.every(
        (day) => Number.isInteger(day) && day >= 0 && day <= 6
      )) throw new Error(`Invalid weekdays in class record ${index + 1}.`);
    });
    eventsRaw.forEach((item, index) => {
      if (!isRecord(item)) throw new Error(`Invalid event record at position ${index + 1}.`);
      requireString(item, 'id', 'event ID');
      requireString(item, 'title', 'event title');
      requireString(item, 'date', 'event date');
    });
    remindersRaw.forEach((item, index) => {
      if (!isRecord(item)) throw new Error(`Invalid reminder record at position ${index + 1}.`);
      requireString(item, 'id', 'reminder ID');
      requireString(item, 'title', 'reminder title');
      requireString(item, 'date', 'reminder date');
      requireString(item, 'time', 'reminder time');
    });

    const settings = data.settings as unknown as AppSettings;
    const validAppearance = ['light', 'dark', 'lavender', 'system'].includes(settings.appearanceMode);
    const validAccent = ['indigo', 'blue', 'purple', 'green', 'rose', 'orange', 'teal'].includes(settings.accentColor);
    if (typeof settings.displayName !== 'string' ||
        typeof settings.university !== 'string' ||
        typeof settings.department !== 'string' ||
        !validAppearance || !validAccent ||
        !['12', '24'].includes(settings.timeFormat) ||
        typeof settings.notificationsEnabled !== 'boolean' ||
        !Number.isFinite(settings.defaultReminderTime)) {
      throw new Error('Invalid backup file: settings contain unsupported values.');
    }

    // All validation is completed before writing, so a bad file cannot partially replace user data.
    const classes = classesRaw as ClassRoutine[];
    const events = eventsRaw as CalendarEvent[];
    const reminders = remindersRaw as Reminder[];
    const entries: [string, string][] = [
      [KEYS.CLASSES, JSON.stringify(classes)],
      [KEYS.EVENTS, JSON.stringify(events)],
      [KEYS.REMINDERS, JSON.stringify(reminders)],
      [KEYS.SETTINGS, JSON.stringify(settings)],
      [KEYS.VERSION, String(STORAGE_VERSION)],
    ];
    await AsyncStorage.multiSet(entries);
    return { classes, events, reminders, settings };
  }
}

export const storageService = new StorageService();
