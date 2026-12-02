import { storageService, generateId, nowISO } from './storageService';
import type { Reminder, NewReminderData } from '@/types/reminder';
import { getNextReminderDate, isValidDateKey, isValidTime } from '@/utils/dateTime';

/**
 * Reminder Service
 *
 * CRUD operations for general-purpose reminders.
 * Notification scheduling is handled by notificationService.
 */

export class ReminderService {
  private reminders: Reminder[] = [];
  private loaded = false;
  private listeners: Array<(reminders: Reminder[]) => void> = [];

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    this.reminders = await storageService.getReminders();
    this.loaded = true;
  }

  private persist(): Promise<void> {
    return storageService.saveReminders(this.reminders);
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb([...this.reminders]));
  }

  subscribe(callback: (reminders: Reminder[]) => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  async getAll(): Promise<Reminder[]> {
    await this.ensureLoaded();
    return [...this.reminders];
  }

  async getById(id: string): Promise<Reminder | null> {
    await this.ensureLoaded();
    return this.reminders.find((r) => r.id === id) ?? null;
  }

  async getUpcoming(limit = 20): Promise<Reminder[]> {
    await this.ensureLoaded();
    const now = new Date();

    return this.reminders
      .filter((r) => !r.isCompleted && getNextReminderDate(r) >= now)
      .sort((a, b) => getNextReminderDate(a).getTime() - getNextReminderDate(b).getTime())
      .slice(0, limit);
  }

  async getCompleted(limit = 50): Promise<Reminder[]> {
    await this.ensureLoaded();
    return this.reminders
      .filter((r) => r.isCompleted)
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
      .slice(0, limit);
  }

  async getOverdue(): Promise<Reminder[]> {
    await this.ensureLoaded();
    const now = new Date();
    return this.reminders
      .filter((r) => !r.isCompleted && getNextReminderDate(r) < now)
      .sort((a, b) => getNextReminderDate(a).getTime() - getNextReminderDate(b).getTime());
  }

  async getByCategory(category: string): Promise<Reminder[]> {
    await this.ensureLoaded();
    if (!category) return this.getAll();
    return this.reminders.filter((r) => r.category === category);
  }

  async create(data: NewReminderData): Promise<Reminder> {
    await this.ensureLoaded();

    if (!data.title.trim()) {
      throw new Error('Reminder title is required');
    }

    const now = nowISO();
    const reminder: Reminder = {
      id: generateId(),
      title: data.title.trim(),
      category: data.category,
      date: data.date,
      time: data.time,
      repeat: data.repeat,
      priority: data.priority,
      notes: data.notes.trim(),
      isCompleted: false,
      notificationIdentifier: null,
      createdAt: now,
      updatedAt: now,
    };

    this.reminders.push(reminder);
    await this.persist();
    this.notify();
    return reminder;
  }

  async update(id: string, data: Partial<NewReminderData>): Promise<Reminder> {
    await this.ensureLoaded();
    const index = this.reminders.findIndex((r) => r.id === id);
    if (index === -1) throw new Error('Reminder not found');

    const existing = this.reminders[index];
    const updated: Reminder = {
      ...existing,
      ...data,
      title: data.title !== undefined ? data.title.trim() : existing.title,
      notes: data.notes !== undefined ? data.notes.trim() : existing.notes,
      updatedAt: nowISO(),
    };

    if (!updated.title.trim()) {
      throw new Error('Reminder title is required');
    }

    this.reminders[index] = updated;
    await this.persist();
    this.notify();
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.ensureLoaded();
    this.reminders = this.reminders.filter((r) => r.id !== id);
    await this.persist();
    this.notify();
  }

  async toggleComplete(id: string): Promise<Reminder> {
    await this.ensureLoaded();
    const index = this.reminders.findIndex((r) => r.id === id);
    if (index === -1) throw new Error('Reminder not found');

    const existing = this.reminders[index];
    const updated: Reminder = {
      ...existing,
      isCompleted: !existing.isCompleted,
      updatedAt: nowISO(),
    };

    this.reminders[index] = updated;
    await this.persist();
    this.notify();
    return updated;
  }

  async setNotificationIdentifier(id: string, identifier: string | null): Promise<void> {
    await this.ensureLoaded();
    const index = this.reminders.findIndex((r) => r.id === id);
    if (index === -1) return;

    this.reminders[index] = {
      ...this.reminders[index],
      notificationIdentifier: identifier,
      updatedAt: nowISO(),
    };
    await this.persist();
    this.notify();
  }

  async getCount(): Promise<number> {
    await this.ensureLoaded();
    return this.reminders.length;
  }

  async reload(): Promise<void> {
    this.reminders = await storageService.getReminders();
    this.loaded = true;
    this.notify();
  }
}

export const reminderService = new ReminderService();
