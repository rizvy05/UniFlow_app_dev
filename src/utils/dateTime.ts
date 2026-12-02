import type { ClassRoutine } from '@/types/class';
import type { Reminder } from '@/types/reminder';
import { timeToMinutes } from '@/types/class';

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}


export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseDateKey(value);
  return toDateKey(parsed) === value;
}

export function isValidTime(value: string): boolean {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return false;
  return true;
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year || 2000, (month || 1) - 1, day || 1);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

export function combineDateTime(dateKey: string, time: string): Date {
  const date = parseDateKey(dateKey);
  const [hours, minutes] = time.split(':').map(Number);
  date.setHours(hours || 0, minutes || 0, 0, 0);
  return date;
}

export function formatTime(time: string, format: '12' | '24' = '12'): string {
  if (!time) return '';
  if (format === '24') return time;
  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const display = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  return `${display}:${pad2(minutes || 0)} ${period}`;
}

export function formatDate(key: string, options?: Intl.DateTimeFormatOptions): string {
  if (!key) return '';
  return parseDateKey(key).toLocaleDateString(undefined, options ?? {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateShort(key: string): string {
  return formatDate(key, { month: 'short', day: 'numeric' });
}

export function formatDateLong(key: string): string {
  return formatDate(key, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

export function getStartOfWeek(date: Date): Date {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay());
  return start;
}

export function getMonthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const start = getStartOfWeek(first);
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

export function classOccursOn(routine: ClassRoutine, dateKey: string): boolean {
  const date = parseDateKey(dateKey);
  if (!routine.daysOfWeek.includes(date.getDay())) return false;
  if (routine.startDate && dateKey < routine.startDate) return false;
  if (routine.endDate && dateKey > routine.endDate) return false;
  if (!routine.repeatWeekly) return routine.startDate === dateKey;
  return true;
}

export function getClassesForDate(routines: ClassRoutine[], dateKey: string): ClassRoutine[] {
  return routines
    .filter((routine) => classOccursOn(routine, dateKey))
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
}

export interface ClassOccurrence {
  routine: ClassRoutine;
  dateKey: string;
  start: Date;
  end: Date;
}

export function getNextClassOccurrence(
  routines: ClassRoutine[],
  from: Date = new Date(),
  daysToSearch = 14
): ClassOccurrence | null {
  const candidates: ClassOccurrence[] = [];
  for (let offset = 0; offset < daysToSearch; offset += 1) {
    const date = addDays(from, offset);
    const dateKey = toDateKey(date);
    for (const routine of getClassesForDate(routines, dateKey)) {
      const start = combineDateTime(dateKey, routine.startTime);
      const end = combineDateTime(dateKey, routine.endTime);
      if (end > from) candidates.push({ routine, dateKey, start, end });
    }
  }
  candidates.sort((a, b) => a.start.getTime() - b.start.getTime());
  return candidates[0] ?? null;
}

export function getNextReminderDate(reminder: Reminder): Date {
  const base = combineDateTime(reminder.date, reminder.time);
  const now = new Date();
  if (reminder.repeat === 'Never' || base > now) return base;
  if (reminder.repeat === 'Daily') {
    const next = new Date(now);
    next.setHours(base.getHours(), base.getMinutes(), 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    return next;
  }
  if (reminder.repeat === 'Weekly') {
    const next = new Date(now);
    next.setHours(base.getHours(), base.getMinutes(), 0, 0);
    let diff = base.getDay() - next.getDay();
    if (diff < 0) diff += 7;
    next.setDate(next.getDate() + diff);
    if (next <= now) next.setDate(next.getDate() + 7);
    return next;
  }
  const buildMonthly = (year: number, monthIndex: number) => {
    const lastDay = new Date(year, monthIndex + 1, 0).getDate();
    return new Date(
      year,
      monthIndex,
      Math.min(base.getDate(), lastDay),
      base.getHours(),
      base.getMinutes(),
      0,
      0
    );
  };
  let monthly = buildMonthly(now.getFullYear(), now.getMonth());
  if (monthly <= now) {
    monthly = buildMonthly(now.getFullYear(), now.getMonth() + 1);
  }
  return monthly;
}
