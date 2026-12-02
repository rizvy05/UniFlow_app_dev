export type EventCategory = 'Assignment' | 'Exam' | 'University Event' | 'Personal' | 'Other';

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  category: EventCategory;
  isAllDay: boolean;
  reminderEnabled: boolean;
  notificationIdentifier?: string | null;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface NewCalendarEventData {
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  category: EventCategory;
  isAllDay: boolean;
  reminderEnabled: boolean;
}

export const EVENT_CATEGORIES: Array<{ value: EventCategory; label: string; color: string }> = [
  { value: 'Assignment', label: 'Assignment', color: '#3B82F6' },
  { value: 'Exam', label: 'Exam', color: '#EF4444' },
  { value: 'University Event', label: 'University Event', color: '#8B5CF6' },
  { value: 'Personal', label: 'Personal', color: '#10B981' },
  { value: 'Other', label: 'Other', color: '#6B7280' },
];

export function getEventCategoryColor(category: EventCategory): string {
  const cat = EVENT_CATEGORIES.find((c) => c.value === category);
  return cat ? cat.color : '#6B7280';
}

export function getEventCategoryLabel(category: EventCategory): string {
  const cat = EVENT_CATEGORIES.find((c) => c.value === category);
  return cat ? cat.label : category;
}
