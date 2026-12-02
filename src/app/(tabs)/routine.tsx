import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';

import { CustomButton } from '@/components/CustomButton';
import { EmptyState } from '@/components/EmptyState';
import { useAppTheme } from '@/context/ThemeContext';
import { classService } from '@/services/classService';
import type { ClassRoutine } from '@/types/class';
import { WEEKDAYS } from '@/types/class';
import { formatTime } from '@/utils/dateTime';

export default function RoutineScreen() {
  const { theme, settings } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [selectedDay, setSelectedDay] = useState(new Date().getDay());
  const [classes, setClasses] = useState<ClassRoutine[]>([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const data = await classService.getByDay(selectedDay);
      if (active) setClasses(data);
    };
    load();
    const unsubscribe = classService.subscribe(() => load());
    return () => {
      active = false;
      unsubscribe();
    };
  }, [selectedDay]);

  const dayLabel = WEEKDAYS.find((day) => day.key === selectedDay)?.label ?? 'Today';

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 100 }]}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>Weekly Routine</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {classes.length} class{classes.length === 1 ? '' : 'es'} on {dayLabel}
            </Text>
          </View>
          <CustomButton
            title="Add"
            onPress={() => router.push('/class/add')}
            fullWidth={false}
            style={styles.addButton}
          />
        </View>

        <View style={styles.dayRow}>
          {WEEKDAYS.map((day) => {
            const active = day.key === selectedDay;
            return (
              <Pressable
                key={day.key}
                onPress={() => setSelectedDay(day.key)}
                style={[
                  styles.dayButton,
                  {
                    backgroundColor: active ? theme.accent : theme.surface,
                    borderColor: active ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text style={[styles.dayShort, { color: active ? '#FFFFFF' : theme.text }]}>
                  {day.short}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {classes.length === 0 ? (
          <EmptyState
            title="No classes scheduled"
            subtitle={`Add a class for ${dayLabel} to get started.`}
            icon={<Text style={styles.emptyIcon}>📚</Text>}
            action={{ label: 'Add Class', onPress: () => router.push('/class/add') }}
          />
        ) : (
          <View style={styles.list}>
            {classes.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => router.push({ pathname: '/class/edit/[id]', params: { id: item.id } })}
                style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <View style={styles.cardTop}>
                  <Text style={[styles.className, { color: theme.text }]}>{item.courseName}</Text>
                  <View style={[styles.badge, { backgroundColor: theme.surfaceElevated }]}>
                    <Text style={[styles.badgeText, { color: theme.textSecondary }]}>
                      {item.classType}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.meta, { color: theme.textSecondary }]}>
                  {formatTime(item.startTime, settings.timeFormat)} –{' '}
                  {formatTime(item.endTime, settings.timeFormat)}
                  {item.room ? ` · Room ${item.room}` : ''}
                </Text>
                {item.courseCode || item.teacherName ? (
                  <Text style={[styles.meta, { color: theme.textMuted }]}>
                    {[item.courseCode, item.teacherName].filter(Boolean).join(' · ')}
                  </Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 18 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { fontSize: 14, marginTop: 2 },
  addButton: { paddingHorizontal: 16, minHeight: 44 },
  dayRow: { flexDirection: 'row', gap: 8 },
  dayButton: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  dayShort: { fontSize: 12, fontWeight: '600' },
  list: { gap: 13 },
  card: { borderWidth: 1, borderRadius: 16, padding: 19, gap: 9, minHeight: 104 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  className: { flex: 1, flexShrink: 1, fontSize: 17, lineHeight: 23, fontWeight: '700' },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  meta: { fontSize: 13 },
  emptyIcon: { fontSize: 32 },
});
