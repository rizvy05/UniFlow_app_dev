export type ReminderPriority = 'Low' | 'Medium' | 'High';
export type ReminderRepeat = 'Never' | 'Daily' | 'Weekly' | 'Monthly';

export interface Reminder {
  id: string;
  title: string;
  category: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  repeat: ReminderRepeat;
  priority: ReminderPriority;
  notes: string;
  isCompleted: boolean;
  notificationIdentifier: string | null;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface NewReminderData {
  title: string;
  category: string;
  date: string;
  time: string;
  repeat: ReminderRepeat;
  priority: ReminderPriority;
  notes: string;
}

export const REMINDER_CATEGORIES: Array<{ value: string; label: string }> = [
  { value: 'University', label: 'University' },
  { value: 'Web Development', label: 'Web Development' },
  { value: 'Government Job', label: 'Government Job' },
  { value: 'Personal', label: 'Personal' },
  { value: 'Other', label: 'Other' },
];

export const REMINDER_REPEAT_OPTIONS: Array<{ value: ReminderRepeat; label: string }> = [
  { value: 'Never', label: 'Never' },
  { value: 'Daily', label: 'Daily' },
  { value: 'Weekly', label: 'Weekly' },
  { value: 'Monthly', label: 'Monthly' },
];

export const REMINDER_PRIORITY_OPTIONS: Array<{ value: ReminderPriority; label: string; color: string }> = [
  { value: 'Low', label: 'Low', color: '#10B981' },
  { value: 'Medium', label: 'Medium', color: '#F59E0B' },
  { value: 'High', label: 'High', color: '#EF4444' },
];

export function getCategoryLabel(value: string): string {
  const cat = REMINDER_CATEGORIES.find((c) => c.value === value);
  return cat ? cat.label : value;
}

export function isOverdue(reminder: Reminder): boolean {
  if (reminder.isCompleted) return false;
  const now = new Date();
  const [rYear, rMonth, rDay] = reminder.date.split('-').map(Number);
  const [rHours, rMinutes] = reminder.time.split(':').map(Number);
  const reminderDate = new Date(rYear, rMonth - 1, rDay, rHours, rMinutes);
  return reminderDate < now;
}
