import { router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useMemo, useState } from 'react';

import { CustomButton } from '@/components/CustomButton';
import { EmptyState } from '@/components/EmptyState';
import { useAppTheme } from '@/context/ThemeContext';
import { classService } from '@/services/classService';
import { reminderService } from '@/services/reminderService';
import type { ClassRoutine } from '@/types/class';
import type { Reminder } from '@/types/reminder';
import {
  formatDate,
  formatTime,
  getClassesForDate,
  getNextClassOccurrence,
  getNextReminderDate,
  toDateKey,
} from '@/utils/dateTime';

export default function HomeScreen() {
  const { theme, settings } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [classes, setClasses] = useState<ClassRoutine[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    classService.getAll().then(setClasses);
    reminderService.getUpcoming(4).then(setReminders);
    const unsubscribeClasses = classService.subscribe(setClasses);
    const unsubscribeReminders = reminderService.subscribe(() => {
      reminderService.getUpcoming(4).then(setReminders);
    });
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => {
      unsubscribeClasses();
      unsubscribeReminders();
      clearInterval(timer);
    };
  }, []);

  const todayKey = toDateKey(now);
  const todayClasses = useMemo(() => getClassesForDate(classes, todayKey), [classes, todayKey]);
  const nextClass = useMemo(() => getNextClassOccurrence(classes, now), [classes, now]);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const completed = todayClasses.filter(
    (item) => Number(item.endTime.split(':')[0]) * 60 + Number(item.endTime.split(':')[1]) <= currentMinutes
  ).length;

  const name = settings.displayName.trim() || 'Student';
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 100 }]}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.greeting, { color: theme.text }]}>
              {greeting(now)}, {name}
            </Text>
            <Text style={[styles.date, { color: theme.textSecondary }]}>
              {formatDate(todayKey, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </Text>
            {settings.university ? (
              <Text style={[styles.university, { color: theme.textMuted }]}>
                {settings.university}
                {settings.department ? ` · ${settings.department}` : ''}
              </Text>
            ) : null}
          </View>
          <View style={[styles.avatar, { backgroundColor: theme.surfaceElevated, overflow: 'hidden' }]}>
            {settings.profileImageUri ? <Image source={{ uri: settings.profileImageUri }} style={styles.avatarPhoto} /> : <Text style={[styles.avatarText, { color: theme.accent }]}>{initials || 'U'}</Text>}
          </View>
        </View>

        <View style={styles.stats}>
          <Stat label="Classes Today" value={todayClasses.length} theme={theme} />
          <Stat label="Completed" value={completed} theme={theme} />
          <Stat label="Reminders" value={reminders.length} theme={theme} />
        </View>

        <View style={styles.quickActions}>
          <CustomButton title="Add Class" onPress={() => router.push('/class/add')} fullWidth={false} style={styles.quick} />
          <CustomButton title="Add Reminder" onPress={() => router.push('/reminder/add')} variant="secondary" fullWidth={false} style={styles.quick} />
          <CustomButton title="View Routine" onPress={() => router.push('/routine')} variant="outline" fullWidth={false} style={styles.quick} />
          <CustomButton title="Calendar" onPress={() => router.push('/calendar')} variant="outline" fullWidth={false} style={styles.quick} />
        </View>

        <Section title="Next Class">
          {nextClass ? (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>{nextClass.routine.courseName}</Text>
                  <Text style={[styles.cardMeta, { color: theme.textSecondary }]}>
                    {[nextClass.routine.courseCode, nextClass.routine.classType]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                <View style={[styles.timeBadge, { backgroundColor: theme.surfaceElevated }]}>
                  <Text style={[styles.timeBadgeText, { color: theme.accent }]}>
                    {formatTime(nextClass.routine.startTime, settings.timeFormat)}
                  </Text>
                </View>
              </View>
              <Text style={[styles.cardMeta, { color: theme.textSecondary }]}>
                {formatDate(nextClass.dateKey, { weekday: 'short', month: 'short', day: 'numeric' })} ·{' '}
                {formatTime(nextClass.routine.startTime, settings.timeFormat)} –{' '}
                {formatTime(nextClass.routine.endTime, settings.timeFormat)}
              </Text>
              <Text style={[styles.cardMeta, { color: theme.textMuted }]}>
                {[nextClass.routine.room ? `Room ${nextClass.routine.room}` : '', nextClass.routine.teacherName]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              <Text style={[styles.countdown, { color: theme.accent }]}>
                {countdown(nextClass.start, now)}
              </Text>
            </View>
          ) : (
            <EmptyState
              title="No upcoming classes"
              subtitle="Add your weekly routine to see what's next."
              action={{ label: 'Add Class', onPress: () => router.push('/class/add') }}
            />
          )}
        </Section>

        <Section title="Today's Schedule">
          {todayClasses.length === 0 ? (
            <EmptyState title="No classes today" subtitle="Enjoy the free time." />
          ) : (
            <View style={styles.list}>
              {todayClasses.map((item) => {
                const start = timeToMinutes(item.startTime);
                const end = timeToMinutes(item.endTime);
                const status = end <= currentMinutes ? 'completed' : start <= currentMinutes ? 'current' : 'upcoming';
                const color = status === 'completed' ? theme.textMuted : status === 'current' ? theme.accent : theme.border;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => router.push({ pathname: '/class/edit/[id]', params: { id: item.id } })}
                    style={[styles.rowItem, { backgroundColor: theme.surface, borderLeftColor: color }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowTitle, { color: theme.text }]}>{item.courseName}</Text>
                      <Text style={[styles.cardMeta, { color: theme.textSecondary }]}>
                        {formatTime(item.startTime, settings.timeFormat)} –{' '}
                        {formatTime(item.endTime, settings.timeFormat)}
                        {item.room ? ` · ${item.room}` : ''}
                      </Text>
                    </View>
                    <Text style={[styles.status, { color }]}>{status}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </Section>

        <Section
          title="Upcoming Reminders"
          action={<Pressable onPress={() => router.push('/reminders')}><Text style={{ color: theme.accent, fontWeight: '600' }}>View all</Text></Pressable>}
        >
          {reminders.length === 0 ? (
            <EmptyState title="No upcoming reminders" subtitle="You're all caught up." />
          ) : (
            <View style={styles.list}>
              {reminders.map((reminder) => (
                <Pressable
                  key={reminder.id}
                  onPress={() => router.push({ pathname: '/reminder/edit/[id]', params: { id: reminder.id } })}
                  style={[styles.rowItem, { backgroundColor: theme.surface, borderLeftColor: theme.accent }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{reminder.title}</Text>
                    <Text style={[styles.cardMeta, { color: theme.textSecondary }]}>
                      {reminder.category || 'Uncategorized'} ·{' '}
                      {formatDate(toDateKey(getNextReminderDate(reminder)), { month: 'short', day: 'numeric' })}{' '}
                      {formatTime(reminder.time, settings.timeFormat)}
                    </Text>
                  </View>
                  <Text style={[styles.status, { color: theme.warning }]}>{reminder.priority}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </Section>
      </ScrollView>
    </View>
  );
}

function Stat({ label, value, theme }: { label: string; value: number; theme: ReturnType<typeof useAppTheme>['theme'] }) {
  return (
    <View style={[styles.stat, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{label}</Text>
    </View>
  );
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  const { theme } = useAppTheme();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
        {action}
      </View>
      {children}
    </View>
  );
}

function greeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

function countdown(start: Date, now: Date): string {
  const minutes = Math.max(0, Math.round((start.getTime() - now.getTime()) / 60000));
  if (minutes <= 1) return 'Starting now';
  if (minutes < 60) return `Starts in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours < 24) return `Starts in ${hours}h${rest ? ` ${rest}m` : ''}`;
  return `Starts in ${Math.ceil(hours / 24)} day${hours >= 48 ? 's' : ''}`;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 18 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greeting: { fontSize: 21, fontWeight: '700' },
  date: { fontSize: 13, marginTop: 3 },
  university: { fontSize: 12, marginTop: 2 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  avatarPhoto: { width: '100%', height: '100%', borderRadius: 21 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, borderWidth: 1, borderRadius: 14, padding: 12 },
  statValue: { fontSize: 22, fontWeight: '700' },
  statLabel: { fontSize: 11, marginTop: 2 },
  quickActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quick: { flexGrow: 1, flexBasis: '45%', minHeight: 46 },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 16, fontWeight: '600' },
  card: { borderWidth: 1, borderRadius: 16, padding: 18, gap: 8 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cardTitle: { flex: 1, flexShrink: 1, fontSize: 18, lineHeight: 24, fontWeight: '700' },
  cardMeta: { fontSize: 12.5, lineHeight: 18 },
  timeBadge: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5 },
  timeBadgeText: { fontSize: 12, fontWeight: '700' },
  countdown: { fontSize: 13, fontWeight: '600', marginTop: 3 },
  list: { gap: 8 },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 13,
    borderRadius: 12,
    borderLeftWidth: 4,
  },
  rowTitle: { fontSize: 14.5, fontWeight: '600' },
  status: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
});
