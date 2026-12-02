export type ClassType = 'Lecture' | 'Lab';

export interface ClassRoutine {
  id: string;
  courseName: string;
  courseCode: string;
  daysOfWeek: number[]; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  classType: ClassType;
  teacherName: string;
  room: string;
  repeatWeekly: boolean;
  startDate: string; // YYYY-MM-DD
  endDate: string | null; // YYYY-MM-DD or null for indefinite
  notes: string;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface NewClassData {
  courseName: string;
  courseCode: string;
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
  classType: ClassType;
  teacherName: string;
  room: string;
  repeatWeekly: boolean;
  startDate: string;
  endDate: string | null;
  notes: string;
}

export interface DayClass {
  id: string;
  courseName: string;
  courseCode: string;
  startTime: string;
  endTime: string;
  classType: ClassType;
  teacherName: string;
  room: string;
}

export const WEEKDAYS: Array<{ key: number; label: string; short: string }> = [
  { key: 1, label: 'Monday', short: 'Mon' },
  { key: 2, label: 'Tuesday', short: 'Tue' },
  { key: 3, label: 'Wednesday', short: 'Wed' },
  { key: 4, label: 'Thursday', short: 'Thu' },
  { key: 5, label: 'Friday', short: 'Fri' },
  { key: 6, label: 'Saturday', short: 'Sat' },
  { key: 0, label: 'Sunday', short: 'Sun' },
];

export function getWeekdayLabel(key: number): string {
  const day = WEEKDAYS.find((d) => d.key === key);
  return day ? day.label : 'Unknown';
}

export function getWeekdayShort(key: number): string {
  const day = WEEKDAYS.find((d) => d.key === key);
  return day ? day.short : 'Unknown';
}

export function parseTime(time: string): { hours: number; minutes: number } {
  const [hours, minutes] = time.split(':').map(Number);
  return { hours: hours ?? 0, minutes: minutes ?? 0 };
}

export function timeToMinutes(time: string): number {
  const { hours, minutes } = parseTime(time);
  return hours * 60 + minutes;
}

export function isOverlapping(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const startAMin = timeToMinutes(startA);
  const endAMin = timeToMinutes(endA);
  const startBMin = timeToMinutes(startB);
  const endBMin = timeToMinutes(endB);
  return startAMin < endBMin && startBMin < endAMin;
}

export function formatTime12(time: string): string {
  const { hours, minutes } = parseTime(time);
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  const displayMinutes = minutes.toString().padStart(2, '0');
  return `${displayHours}:${displayMinutes} ${period}`;
}

export function formatTime24(time: string): string {
  return time;
}
