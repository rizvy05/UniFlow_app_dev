import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useMemo, useState } from 'react';

import { EmptyState } from '@/components/EmptyState';
import { useAppTheme } from '@/context/ThemeContext';
import { notificationService } from '@/services/notificationService';
import { reminderService } from '@/services/reminderService';
import type { Reminder } from '@/types/reminder';
import { REMINDER_CATEGORIES } from '@/types/reminder';
import { formatDate, formatTime, getNextReminderDate, toDateKey } from '@/utils/dateTime';

type Tab = 'upcoming' | 'completed' | 'overdue';
const TABS: Tab[] = ['upcoming', 'completed', 'overdue'];

export default function RemindersScreen() {
  const { theme, settings } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [tab, setTab] = useState<Tab>('upcoming');
  const [category, setCategory] = useState('all');

  useEffect(() => {
    reminderService.getAll().then(setReminders);
    return reminderService.subscribe(setReminders);
  }, []);

  const filtered = useMemo(() => {
    const now = new Date();
    const list = reminders.filter((reminder) => {
      if (category !== 'all' && reminder.category !== category) return false;
      const next = getNextReminderDate(reminder);
      if (tab === 'completed') return reminder.isCompleted;
      if (tab === 'overdue') return !reminder.isCompleted && next < now;
      return !reminder.isCompleted && next >= now;
    });
    return list.sort((a, b) => {
      if (tab === 'completed') return a.updatedAt < b.updatedAt ? 1 : -1;
      return getNextReminderDate(a).getTime() - getNextReminderDate(b).getTime();
    });
  }, [reminders, tab, category]);

  const toggle = async (reminder: Reminder) => {
    const updated = await reminderService.toggleComplete(reminder.id);
    if (updated.isCompleted) {
      await notificationService.cancel(reminder.notificationIdentifier);
      await reminderService.setNotificationIdentifier(reminder.id, null);
    } else if (settings.notificationsEnabled) {
      const identifier = await notificationService.scheduleForReminder(updated);
      await reminderService.setNotificationIdentifier(reminder.id, identifier);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 110 }]}>
        <View>
          <Text style={[styles.title, { color: theme.text }]}>Reminders</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {filtered.length} reminder{filtered.length === 1 ? '' : 's'}
          </Text>
        </View>

        <View style={styles.tabRow}>
          {TABS.map((item) => {
            const active = item === tab;
            return (
              <Pressable
                key={item}
                onPress={() => setTab(item)}
                style={[
                  styles.tab,
                  {
                    backgroundColor: active ? theme.accent : theme.surface,
                    borderColor: active ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text style={[styles.tabText, { color: active ? '#FFFFFF' : theme.text }]}>
                  {item.charAt(0).toUpperCase() + item.slice(1)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {[{ value: 'all', label: 'All' }, ...REMINDER_CATEGORIES].map((item) => {
            const active = item.value === category;
            return (
              <Pressable
                key={item.value}
                onPress={() => setCategory(item.value)}
                style={[
                  styles.filterChip,
                  { borderColor: active ? theme.accent : theme.border },
                ]}
              >
                <Text style={{ color: active ? theme.accent : theme.textSecondary, fontSize: 13 }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {filtered.length === 0 ? (
          <EmptyState
            title={`No ${tab} reminders`}
            subtitle="Create a reminder to keep track of anything important."
            icon={<Text style={styles.emptyIcon}>🔔</Text>}
            action={{ label: 'Add Reminder', onPress: () => router.push('/reminder/add') }}
          />
        ) : (
          <View style={styles.list}>
            {filtered.map((reminder) => {
              const next = getNextReminderDate(reminder);
              return (
                <Pressable
                  key={reminder.id}
                  onPress={() =>
                    router.push({ pathname: '/reminder/edit/[id]', params: { id: reminder.id } })
                  }
                  style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
                >
                  <Pressable
                    onPress={() => toggle(reminder)}
                    hitSlop={10}
                    style={[
                      styles.checkbox,
                      {
                        borderColor: reminder.isCompleted ? theme.success : theme.border,
                        backgroundColor: reminder.isCompleted ? theme.success : 'transparent',
                      },
                    ]}
                  >
                    {reminder.isCompleted ? <Text style={styles.check}>✓</Text> : null}
                  </Pressable>
                  <View style={styles.cardBody}>
                    <Text
                      style={[
                        styles.cardTitle,
                        {
                          color: theme.text,
                          textDecorationLine: reminder.isCompleted ? 'line-through' : 'none',
                        },
                      ]}
                    >
                      {reminder.title}
                    </Text>
                    <Text style={[styles.meta, { color: theme.textSecondary }]}>
                      {reminder.category || 'Uncategorized'} · {formatDate(toDateKey(next), { month: 'short', day: 'numeric' })}{' '}
                      {formatTime(reminder.time, settings.timeFormat)}
                    </Text>
                  </View>
                  <Text style={[styles.priority, { color: priorityColor(reminder.priority) }]}>
                    {reminder.priority}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Pressable
        onPress={() => router.push('/reminder/add')}
        style={[styles.fab, { backgroundColor: theme.accent, bottom: insets.bottom + 24 }]}
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

function priorityColor(priority: string): string {
  if (priority === 'High') return '#EF4444';
  if (priority === 'Medium') return '#F59E0B';
  return '#10B981';
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 16 },
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { fontSize: 14, marginTop: 2 },
  tabRow: { flexDirection: 'row', gap: 8 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
  tabText: { fontSize: 13, fontWeight: '600' },
  filterRow: { gap: 8, paddingVertical: 2 },
  filterChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  list: { gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 14 },
  checkbox: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  check: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  cardBody: { flex: 1, gap: 3 },
  cardTitle: { fontSize: 15, fontWeight: '600' },
  meta: { fontSize: 12.5 },
  priority: { fontSize: 11, fontWeight: '700' },
  fab: {
    position: 'absolute',
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  fabText: { color: '#FFFFFF', fontSize: 30, lineHeight: 34, fontWeight: '500' },
  emptyIcon: { fontSize: 32 },
});
