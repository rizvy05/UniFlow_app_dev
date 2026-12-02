import { storageService, generateId, nowISO } from './storageService';
import type { ClassRoutine, NewClassData } from '@/types/class';
import { isOverlapping, timeToMinutes } from '@/types/class';
import { isValidDateKey, isValidTime } from '@/utils/dateTime';

/**
 * Class Routine Service
 *
 * CRUD operations for weekly class routines with validation,
 * overlap detection, and recurring class support.
 */

export class ClassService {
  private classes: ClassRoutine[] = [];
  private loaded = false;
  private listeners: Array<(classes: ClassRoutine[]) => void> = [];

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    this.classes = await storageService.getClasses();
    this.loaded = true;
  }

  private persist(): Promise<void> {
    return storageService.saveClasses(this.classes);
  }

  private static dateRange(routine: {
    repeatWeekly: boolean;
    startDate: string;
    endDate: string | null;
  }): { start: string; end: string } {
    return {
      start: routine.startDate,
      end: routine.repeatWeekly ? (routine.endDate ?? '9999-12-31') : routine.startDate,
    };
  }

  private findOverlap(
    data: NewClassData,
    excludeId?: string
  ): { routine: ClassRoutine; day: number } | null {
    const candidateRange = ClassService.dateRange(data);

    for (const routine of this.classes) {
      if (routine.id === excludeId) continue;
      const day = routine.daysOfWeek.find((value) => data.daysOfWeek.includes(value));
      if (day === undefined) continue;
      if (!isOverlapping(data.startTime, data.endTime, routine.startTime, routine.endTime)) {
        continue;
      }
      const existingRange = ClassService.dateRange(routine);
      if (candidateRange.start <= existingRange.end && existingRange.start <= candidateRange.end) {
        return { routine, day };
      }
    }

    return null;
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb([...this.classes]));
  }

  subscribe(callback: (classes: ClassRoutine[]) => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  async getAll(): Promise<ClassRoutine[]> {
    await this.ensureLoaded();
    return [...this.classes];
  }

  async getById(id: string): Promise<ClassRoutine | null> {
    await this.ensureLoaded();
    return this.classes.find((c) => c.id === id) ?? null;
  }

  async getByDay(dayOfWeek: number): Promise<ClassRoutine[]> {
    await this.ensureLoaded();
    const now = new Date();
    const nextDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const offset = (dayOfWeek - now.getDay() + 7) % 7;
    nextDate.setDate(nextDate.getDate() + offset);
    const dateStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(
      nextDate.getDate()
    ).padStart(2, '0')}`;

    return this.classes
      .filter((c) => c.daysOfWeek.includes(dayOfWeek))
      .filter((c) => {
        if (c.startDate && c.startDate > dateStr) return false;
        if (c.endDate && c.endDate < dateStr) return false;
        if (!c.repeatWeekly) return c.startDate === dateStr;
        return true;
      })
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }

  async getForDate(dateStr: string): Promise<ClassRoutine[]> {
    await this.ensureLoaded();
    const [year, month, day] = dateStr.split('-').map(Number);
    const dayOfWeek = new Date(year, month - 1, day).getDay();

    return this.classes
      .filter((c) => c.daysOfWeek.includes(dayOfWeek))
      .filter((c) => {
        if (c.startDate && c.startDate > dateStr) return false;
        if (c.endDate && c.endDate < dateStr) return false;
        if (!c.repeatWeekly) return c.startDate === dateStr;
        return true;
      })
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }

  async create(data: NewClassData): Promise<ClassRoutine> {
    await this.ensureLoaded();

    // Validation
    if (!data.courseName.trim()) {
      throw new Error('Course name is required');
    }

    if (!isValidTime(data.startTime) || !isValidTime(data.endTime)) {
      throw new Error('Enter valid class start and end times.');
    }
    if (timeToMinutes(data.endTime) <= timeToMinutes(data.startTime)) {
      throw new Error('End time must be later than start time');
    }

    if (data.daysOfWeek.length === 0) {
      throw new Error('At least one weekday must be selected');
    }

    if (!isValidDateKey(data.startDate) || (data.endDate !== null && !isValidDateKey(data.endDate))) {
      throw new Error('Enter a valid class start and end date.');
    }

    if (data.endDate && data.endDate < data.startDate) {
      throw new Error('End date must be after the start date');
    }

    // Overlap detection across shared weekdays whose date ranges intersect
    const normalizedDays = data.repeatWeekly
      ? data.daysOfWeek
      : [new Date(`${data.startDate}T00:00:00`).getDay()];
    const normalizedData: NewClassData = { ...data, daysOfWeek: normalizedDays };
    const overlap = this.findOverlap(normalizedData);
    if (overlap) {
      throw new Error(
        `Time overlaps with existing class "${overlap.routine.courseName}" on ${getWeekdayLabel(
          overlap.day
        )}`
      );
    }

    const now = nowISO();
    const newClass: ClassRoutine = {
      id: generateId(),
      courseName: data.courseName.trim(),
      courseCode: data.courseCode.trim(),
      daysOfWeek: [...normalizedDays].sort((a, b) => a - b),
      startTime: data.startTime,
      endTime: data.endTime,
      classType: data.classType,
      teacherName: data.teacherName.trim(),
      room: data.room.trim(),
      repeatWeekly: data.repeatWeekly,
      startDate: data.startDate,
      endDate: data.endDate,
      notes: data.notes.trim(),
      createdAt: now,
      updatedAt: now,
    };

    this.classes.push(newClass);
    await this.persist();
    this.notify();
    return newClass;
  }

  async update(id: string, data: Partial<NewClassData>): Promise<ClassRoutine> {
    await this.ensureLoaded();
    const index = this.classes.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Class not found');

    const existing = this.classes[index];
    const normalizedDays = data.repeatWeekly === false || (data.repeatWeekly === undefined && !existing.repeatWeekly)
      ? [(data.startDate ?? existing.startDate)]
          .map((key) => new Date(`${key}T00:00:00`).getDay())
      : data.daysOfWeek ?? existing.daysOfWeek;
    const updated: ClassRoutine = {
      ...existing,
      ...data,
      courseName: data.courseName !== undefined ? data.courseName.trim() : existing.courseName,
      courseCode: data.courseCode !== undefined ? data.courseCode.trim() : existing.courseCode,
      teacherName: data.teacherName !== undefined ? data.teacherName.trim() : existing.teacherName,
      room: data.room !== undefined ? data.room.trim() : existing.room,
      notes: data.notes !== undefined ? data.notes.trim() : existing.notes,
      daysOfWeek: [...normalizedDays].sort((a, b) => a - b),
      updatedAt: nowISO(),
    };

    // Validation
    if (!updated.courseName.trim()) {
      throw new Error('Course name is required');
    }
    if (!isValidDateKey(updated.startDate) || (updated.endDate !== null && !isValidDateKey(updated.endDate))) {
      throw new Error('Enter a valid class start and end date.');
    }
    if (!isValidTime(updated.startTime) || !isValidTime(updated.endTime)) {
      throw new Error('Enter valid class start and end times.');
    }
    if (timeToMinutes(updated.endTime) <= timeToMinutes(updated.startTime)) {
      throw new Error('End time must be later than start time');
    }
    if (updated.daysOfWeek.length === 0) {
      throw new Error('At least one weekday must be selected');
    }
    if (updated.endDate && updated.endDate < updated.startDate) {
      throw new Error('End date must be after the start date');
    }

    // Overlap detection (excluding self)
    const overlap = this.findOverlap(updated, id);
    if (overlap) {
      throw new Error(
        `Time overlaps with existing class "${overlap.routine.courseName}" on ${getWeekdayLabel(
          overlap.day
        )}`
      );
    }

    this.classes[index] = updated;
    await this.persist();
    this.notify();
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.ensureLoaded();
    this.classes = this.classes.filter((c) => c.id !== id);
    await this.persist();
    this.notify();
  }

  async duplicate(id: string): Promise<ClassRoutine> {
    await this.ensureLoaded();
    const existing = this.classes.find((c) => c.id === id);
    if (!existing) throw new Error('Class not found');

    return this.create({
      courseName: existing.courseName,
      courseCode: existing.courseCode,
      daysOfWeek: existing.daysOfWeek,
      startTime: existing.startTime,
      endTime: existing.endTime,
      classType: existing.classType,
      teacherName: existing.teacherName,
      room: existing.room,
      repeatWeekly: existing.repeatWeekly,
      startDate: existing.startDate,
      endDate: existing.endDate,
      notes: existing.notes,
    });
  }

  async getCount(): Promise<number> {
    await this.ensureLoaded();
    return this.classes.length;
  }

  async reload(): Promise<void> {
    this.classes = await storageService.getClasses();
    this.loaded = true;
    this.notify();
  }

  async getUpcoming(limit = 10): Promise<ClassRoutine[]> {
    await this.ensureLoaded();
    const now = new Date();
    const currentDay = now.getDay();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    // Get classes for today that haven't started yet, plus future days
    const upcoming: ClassRoutine[] = [];

    // Check today
    const todayClasses = await this.getByDay(currentDay);
    for (const c of todayClasses) {
      const endMin = timeToMinutes(c.endTime);
      if (endMin > currentMinutes) {
        upcoming.push(c);
      }
    }

    // Check next 6 days
    for (let offset = 1; offset <= 6; offset++) {
      const futureDate = new Date(now);
      futureDate.setDate(now.getDate() + offset);
      const dayOfWeek = futureDate.getDay();
      const dayClasses = await this.getByDay(dayOfWeek);
      upcoming.push(...dayClasses);
    }

    // Sort by date then time, dedupe by id
    const seen = new Set<string>();
    const unique = upcoming.filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });

    return unique.slice(0, limit);
  }
}

function getWeekdayLabel(key: number): string {
  const labels: Record<number, string> = {
    0: 'Sunday', 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday',
    4: 'Thursday', 5: 'Friday', 6: 'Saturday',
  };
  return labels[key] ?? 'Unknown';
}

export const classService = new ClassService();
