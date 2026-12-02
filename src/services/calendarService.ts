import { storageService, generateId, nowISO } from './storageService';
import type { CalendarEvent, NewCalendarEventData } from '@/types/calendar';
import { timeToMinutes } from '@/types/class';
import { isValidDateKey, isValidTime, toDateKey } from '@/utils/dateTime';

/**
 * Calendar Event Service
 *
 * CRUD operations for calendar events.
 * Recurring classes are integrated from the class service separately.
 */

export class CalendarService {
  private events: CalendarEvent[] = [];
  private loaded = false;
  private listeners: Array<(events: CalendarEvent[]) => void> = [];

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    this.events = await storageService.getEvents();
    this.loaded = true;
  }

  private persist(): Promise<void> {
    return storageService.saveEvents(this.events);
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb([...this.events]));
  }

  subscribe(callback: (events: CalendarEvent[]) => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  async getAll(): Promise<CalendarEvent[]> {
    await this.ensureLoaded();
    return [...this.events];
  }

  async getById(id: string): Promise<CalendarEvent | null> {
    await this.ensureLoaded();
    return this.events.find((e) => e.id === id) ?? null;
  }

  async getForDate(dateStr: string): Promise<CalendarEvent[]> {
    await this.ensureLoaded();
    return this.events
      .filter((e) => e.date === dateStr)
      .sort((a, b) => {
        if (a.isAllDay && b.isAllDay) return 0;
        if (a.isAllDay) return -1;
        if (b.isAllDay) return 1;
        return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
      });
  }

  async getUpcoming(limit = 20): Promise<CalendarEvent[]> {
    await this.ensureLoaded();
    const now = new Date();
    const todayStr = toDateKey(now);
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    return this.events
      .filter((e) => {
        if (e.date < todayStr) return false;
        if (e.date === todayStr) {
          return timeToMinutes(e.startTime) > currentMinutes;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? -1 : 1;
        return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
      })
      .slice(0, limit);
  }

  async create(data: NewCalendarEventData): Promise<CalendarEvent> {
    await this.ensureLoaded();

    if (!data.title.trim()) {
      throw new Error('Event title is required');
    }

    if (!data.isAllDay && timeToMinutes(data.endTime) <= timeToMinutes(data.startTime)) {
      throw new Error('End time must be later than start time');
    }

    const now = nowISO();
    const event: CalendarEvent = {
      id: generateId(),
      title: data.title.trim(),
      description: data.description.trim(),
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      category: data.category,
      isAllDay: data.isAllDay,
      reminderEnabled: data.reminderEnabled,
      createdAt: now,
      updatedAt: now,
    };

    this.events.push(event);
    await this.persist();
    this.notify();
    return event;
  }

  async update(id: string, data: Partial<NewCalendarEventData>): Promise<CalendarEvent> {
    await this.ensureLoaded();
    const index = this.events.findIndex((e) => e.id === id);
    if (index === -1) throw new Error('Event not found');

    const existing = this.events[index];
    const updated: CalendarEvent = {
      ...existing,
      ...data,
      title: data.title !== undefined ? data.title.trim() : existing.title,
      description: data.description !== undefined ? data.description.trim() : existing.description,
      updatedAt: nowISO(),
    };

    if (!updated.title.trim()) {
      throw new Error('Event title is required');
    }
    if (!isValidDateKey(updated.date) || (!updated.isAllDay && (!isValidTime(updated.startTime) || !isValidTime(updated.endTime)))) {
      throw new Error('Enter a valid event date and time.');
    }
    if (!updated.isAllDay && timeToMinutes(updated.endTime) <= timeToMinutes(updated.startTime)) {
      throw new Error('End time must be later than start time');
    }

    this.events[index] = updated;
    await this.persist();
    this.notify();
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.ensureLoaded();
    this.events = this.events.filter((e) => e.id !== id);
    await this.persist();
    this.notify();
  }

  async getCount(): Promise<number> {
    await this.ensureLoaded();
    return this.events.length;
  }

  async setNotificationIdentifier(id: string, identifier: string | null): Promise<void> {
    await this.ensureLoaded();
    const index = this.events.findIndex((event) => event.id === id);
    if (index === -1) return;
    this.events[index] = {
      ...this.events[index],
      notificationIdentifier: identifier,
      updatedAt: nowISO(),
    };
    await this.persist();
    this.notify();
  }

  async reload(): Promise<void> {
    this.events = await storageService.getEvents();
    this.loaded = true;
    this.notify();
  }
}

export const calendarService = new CalendarService();
