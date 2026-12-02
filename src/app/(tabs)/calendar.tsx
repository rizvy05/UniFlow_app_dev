import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useMemo, useState } from 'react';

import { EmptyState } from '@/components/EmptyState';
import { useAppTheme } from '@/context/ThemeContext';
import { calendarService } from '@/services/calendarService';
import { classService } from '@/services/classService';
import type { CalendarEvent, EventCategory } from '@/types/calendar';
import { EVENT_CATEGORIES } from '@/types/calendar';
import type { ClassRoutine } from '@/types/class';
import {
  addDays,
  addMonths,
  formatDate,
  formatTime,
  getClassesForDate,
  getMonthGrid,
  getStartOfWeek,
  parseDateKey,
  toDateKey,
} from '@/utils/dateTime';

type ViewMode = 'month' | 'week' | 'agenda';

interface CalendarItem {
  key: string;
  id: string;
  kind: 'class' | 'event';
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  color: string;
  label: string;
  allDay: boolean;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarScreen() {
  const { theme, settings } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [classes, setClasses] = useState<ClassRoutine[]>([]);
  const [view, setView] = useState<ViewMode>('month');
  const [selectedDate, setSelectedDate] = useState(toDateKey(new Date()));
  const [cursor, setCursor] = useState(new Date());
  const [category, setCategory] = useState<'all' | EventCategory>('all');

  useEffect(() => {
    calendarService.getAll().then(setEvents);
    classService.getAll().then(setClasses);
    const unsubscribeEvents = calendarService.subscribe(setEvents);
    const unsubscribeClasses = classService.subscribe(setClasses);
    return () => {
      unsubscribeEvents();
      unsubscribeClasses();
    };
  }, []);

  const itemsForDate = (dateKey: string): CalendarItem[] => {
    const classItems: CalendarItem[] = (category === 'all' ? getClassesForDate(classes, dateKey) : []).map((routine) => ({
      key: `class-${routine.id}-${dateKey}`,
      id: routine.id,
      kind: 'class',
      title: routine.courseName,
      date: dateKey,
      startTime: routine.startTime,
      endTime: routine.endTime,
      color: theme.accent,
      label: routine.classType,
      allDay: false,
    }));
    const eventItems: CalendarItem[] = events
      .filter((event) => event.date === dateKey)
      .filter((event) => category === 'all' || event.category === category)
      .map((event) => ({
        key: `event-${event.id}`,
        id: event.id,
        kind: 'event',
        title: event.title,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        color: EVENT_CATEGORIES.find((item) => item.value === event.category)?.color ?? theme.accent,
        label: event.category,
        allDay: event.isAllDay,
      }));
    return [...eventItems, ...classItems].sort((a, b) => {
      if (a.allDay && !b.allDay) return -1;
      if (!a.allDay && b.allDay) return 1;
      return a.startTime.localeCompare(b.startTime);
    });
  };

  const selectedItems = itemsForDate(selectedDate);

  const monthDays = useMemo(
    () => getMonthGrid(cursor.getFullYear(), cursor.getMonth()),
    [cursor]
  );

  const weekStart = useMemo(() => getStartOfWeek(parseDateKey(selectedDate)), [selectedDate]);
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)), [weekStart]);

  const agendaGroups: { date: string; items: CalendarItem[] }[] = [];
  const agendaStart = new Date();
  for (let offset = 0; offset < 60 && agendaGroups.length < 40; offset += 1) {
    const key = toDateKey(addDays(agendaStart, offset));
    const items = itemsForDate(key);
    if (items.length > 0) agendaGroups.push({ date: key, items });
  }

  const todayKey = toDateKey(new Date());

  const renderItems = (items: CalendarItem[]) => {
    if (items.length === 0) {
      return (
        <EmptyState
          title="Nothing scheduled"
          subtitle="Add an event or class for this day."
          action={{
            label: 'Add Event',
            onPress: () => router.push({ pathname: '/event/add', params: { date: selectedDate } }),
          }}
        />
      );
    }
    return (
      <View style={styles.itemList}>
        {items.map((item) => (
          <Pressable
            key={item.key}
            onPress={() =>
              router.push(
                item.kind === 'class'
                  ? { pathname: '/class/edit/[id]', params: { id: item.id } }
                  : { pathname: '/event/edit/[id]', params: { id: item.id } }
              )
            }
            style={[styles.item, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <View style={[styles.itemDot, { backgroundColor: item.color }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemTitle, { color: theme.text }]}>{item.title}</Text>
              <Text style={[styles.itemMeta, { color: theme.textSecondary }]}>
                {item.allDay
                  ? 'All day'
                  : `${formatTime(item.startTime, settings.timeFormat)} – ${formatTime(
                      item.endTime,
                      settings.timeFormat
                    )}`}{' '}
                · {item.label}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 110 }]}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>Calendar</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {formatDate(selectedDate, { weekday: 'long', month: 'long', day: 'numeric' })}
            </Text>
          </View>
          <View style={styles.viewRow}>
            {(['month', 'week', 'agenda'] as const).map((mode) => {
              const active = mode === view;
              return (
                <Pressable
                  key={mode}
                  onPress={() => setView(mode)}
                  style={[
                    styles.viewButton,
                    {
                      backgroundColor: active ? theme.accent : theme.surface,
                      borderColor: active ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : theme.text, fontSize: 12, fontWeight: '600' }}>
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          <Pressable
            onPress={() => setCategory('all')}
            style={[styles.filterChip, { borderColor: category === 'all' ? theme.accent : theme.border }]}
          >
            <Text style={{ color: category === 'all' ? theme.accent : theme.textSecondary, fontSize: 12 }}>All</Text>
          </Pressable>
          {EVENT_CATEGORIES.map((item) => {
            const active = category === item.value;
            return (
              <Pressable
                key={item.value}
                onPress={() => setCategory(item.value)}
                style={[styles.filterChip, { borderColor: active ? item.color : theme.border }]}
              >
                <Text style={{ color: active ? item.color : theme.textSecondary, fontSize: 12 }}>{item.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {view === 'month' ? (
          <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.monthNav}>
              <Pressable onPress={() => setCursor(addMonths(cursor, -1))} hitSlop={10}>
                <Text style={[styles.navText, { color: theme.accent }]}>‹</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  const now = new Date();
                  setCursor(now);
                  setSelectedDate(toDateKey(now));
                }}
              >
                <Text style={[styles.monthLabel, { color: theme.text }]}>
                  {cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                </Text>
              </Pressable>
              <Pressable onPress={() => setCursor(addMonths(cursor, 1))} hitSlop={10}>
                <Text style={[styles.navText, { color: theme.accent }]}>›</Text>
              </Pressable>
            </View>
            <View style={styles.weekHeader}>
              {WEEKDAY_LABELS.map((label) => (
                <Text key={label} style={[styles.weekHeaderText, { color: theme.textMuted }]}>
                  {label}
                </Text>
              ))}
            </View>
            <View style={styles.grid}>
              {monthDays.map((day) => {
                const key = toDateKey(day);
                const selected = key === selectedDate;
                const isToday = key === todayKey;
                const inMonth = day.getMonth() === cursor.getMonth();
                const items = itemsForDate(key);
                return (
                  <Pressable
                    key={key}
                    onPress={() => {
                      setSelectedDate(key);
                      if (!inMonth) setCursor(day);
                    }}
                    style={[
                      styles.dayCell,
                      selected && { backgroundColor: theme.accent },
                      !selected && isToday && { borderColor: theme.accent, borderWidth: 1 },
                    ]}
                  >
                    <Text
                      style={{
                        color: selected ? '#FFFFFF' : inMonth ? theme.text : theme.textMuted,
                        fontSize: 12,
                        fontWeight: isToday ? '700' : '500',
                      }}
                    >
                      {day.getDate()}
                    </Text>
                    <View style={styles.dots}>
                      {items.slice(0, 3).map((item) => (
                        <View
                          key={item.key}
                          style={[
                            styles.dot,
                            { backgroundColor: selected ? '#FFFFFF' : item.color },
                          ]}
                        />
                      ))}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {view === 'week' ? (
          <View style={styles.weekRow}>
            {weekDays.map((day) => {
              const key = toDateKey(day);
              const selected = key === selectedDate;
              const items = itemsForDate(key);
              return (
                <Pressable
                  key={key}
                  onPress={() => setSelectedDate(key)}
                  style={[
                    styles.weekDay,
                    {
                      backgroundColor: selected ? theme.accent : theme.surface,
                      borderColor: selected ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <Text style={{ color: selected ? '#FFFFFF' : theme.textMuted, fontSize: 10 }}>
                    {WEEKDAY_LABELS[day.getDay()]}
                  </Text>
                  <Text style={{ color: selected ? '#FFFFFF' : theme.text, fontSize: 15, fontWeight: '700' }}>
                    {day.getDate()}
                  </Text>
                  {items.length > 0 ? (
                    <View style={[styles.dot, { backgroundColor: selected ? '#FFFFFF' : theme.accent }]} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {view === 'agenda' ? (
          <View style={styles.agenda}>
            {agendaGroups.length === 0 ? (
              <EmptyState
                title="Your agenda is clear"
                subtitle="Add an event to see it here."
                action={{ label: 'Add Event', onPress: () => router.push('/event/add') }}
              />
            ) : (
              agendaGroups.map((group) => (
                <View key={group.date} style={styles.agendaGroup}>
                  <Text style={[styles.agendaDate, { color: theme.accent }]}>
                    {formatDate(group.date, { weekday: 'long', month: 'short', day: 'numeric' })}
                  </Text>
                  {renderItems(group.items)}
                </View>
              ))
            )}
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {formatDate(selectedDate, { weekday: 'long', month: 'short', day: 'numeric' })}
            </Text>
            {renderItems(selectedItems)}
          </View>
        )}
      </ScrollView>

      <Pressable
        onPress={() => router.push({ pathname: '/event/add', params: { date: selectedDate } })}
        style={[styles.fab, { backgroundColor: theme.accent, bottom: insets.bottom + 24 }]}
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 16 },
  header: { gap: 12 },
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { fontSize: 13, marginTop: 2 },
  viewRow: { flexDirection: 'row', gap: 6 },
  viewButton: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 9, borderWidth: 1 },
  filterRow: { gap: 6, paddingVertical: 1 },
  filterChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  panel: { borderWidth: 1, borderRadius: 16, padding: 10 },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6, paddingBottom: 8 },
  navText: { fontSize: 26, fontWeight: '500', paddingHorizontal: 10 },
  monthLabel: { fontSize: 15, fontWeight: '700' },
  weekHeader: { flexDirection: 'row' },
  weekHeaderText: { flex: 1, textAlign: 'center', fontSize: 10, fontWeight: '600', paddingBottom: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: `${100 / 7}%`, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 9, gap: 3 },
  dots: { flexDirection: 'row', gap: 2, height: 4 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  weekRow: { flexDirection: 'row', gap: 4 },
  weekDay: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
  agenda: { gap: 16 },
  agendaGroup: { gap: 8 },
  agendaDate: { fontSize: 13, fontWeight: '700', textTransform: 'capitalize' },
  section: { gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '600' },
  itemList: { gap: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, padding: 12 },
  itemDot: { width: 4, height: 34, borderRadius: 2 },
  itemTitle: { fontSize: 14, fontWeight: '600' },
  itemMeta: { fontSize: 12, marginTop: 2 },
  fab: { position: 'absolute', right: 24, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', elevation: 5 },
  fabText: { color: '#FFFFFF', fontSize: 30, lineHeight: 34, fontWeight: '500' },
});
