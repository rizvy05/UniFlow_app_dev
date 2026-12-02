import { router } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect, useState } from 'react';

import { ChoiceChips } from '@/components/ChoiceChips';
import { CustomButton } from '@/components/CustomButton';
import { CustomInput } from '@/components/CustomInput';
import { DateTimeField } from '@/components/DateTimeField';
import { ToggleRow } from '@/components/ToggleRow';
import { useAppTheme } from '@/context/ThemeContext';
import { calendarService } from '@/services/calendarService';
import { notificationService } from '@/services/notificationService';
import type { EventCategory, NewCalendarEventData } from '@/types/calendar';
import { EVENT_CATEGORIES } from '@/types/calendar';
import { timeToMinutes } from '@/types/class';
import { toDateKey } from '@/utils/dateTime';

interface EventFormProps {
  eventId?: string;
  initialDate?: string;
}

export function EventForm({ eventId, initialDate }: EventFormProps) {
  const { theme, settings } = useAppTheme();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(initialDate || toDateKey(new Date()));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState<EventCategory>('University Event');
  const [isAllDay, setIsAllDay] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!eventId) return;
    calendarService.getById(eventId).then((event) => {
      if (!event) return;
      setTitle(event.title);
      setDescription(event.description);
      setDate(event.date);
      setStartTime(event.startTime);
      setEndTime(event.endTime);
      setCategory(event.category);
      setIsAllDay(event.isAllDay);
      setReminderEnabled(event.reminderEnabled);
    });
  }, [eventId]);

  const save = async () => {
    setError('');
    if (!title.trim()) {
      setError('Event title is required.');
      return;
    }
    if (!isAllDay && timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setError('End time must be later than start time.');
      return;
    }

    const data: NewCalendarEventData = {
      title,
      description,
      date,
      startTime,
      endTime,
      category,
      isAllDay,
      reminderEnabled,
    };

    setSaving(true);
    try {
      const existing = eventId ? await calendarService.getById(eventId) : null;
      if (existing?.notificationIdentifier) {
        await notificationService.cancel(existing.notificationIdentifier);
      }
      const saved = eventId
        ? await calendarService.update(eventId, data)
        : await calendarService.create(data);

      if (saved.reminderEnabled && settings.notificationsEnabled) {
        const identifier = await notificationService.scheduleForEvent(
          saved,
          settings.defaultReminderTime
        );
        await calendarService.setNotificationIdentifier(saved.id, identifier);
      }
      router.back();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this event.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!eventId) return;
    Alert.alert('Delete event?', 'This event will be removed from your calendar.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const existing = await calendarService.getById(eventId);
          if (existing?.notificationIdentifier) {
            await notificationService.cancel(existing.notificationIdentifier);
          }
          await calendarService.delete(eventId);
          router.back();
        },
      },
    ]);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: theme.background }}
    >
      <CustomInput label="Title *" value={title} onChangeText={setTitle} placeholder="e.g. Midterm exam" />
      <CustomInput
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder="Optional"
        multiline
        numberOfLines={3}
        style={styles.notes}
      />

      <DateTimeField label="Date *" mode="date" value={date} onChange={setDate} />

      <View style={styles.group}>
        <ToggleRow label="All day" value={isAllDay} onValueChange={setIsAllDay} />
      </View>

      {!isAllDay ? (
        <View style={styles.row}>
          <View style={styles.flex}>
            <DateTimeField label="Start time" mode="time" value={startTime} onChange={setStartTime} />
          </View>
          <View style={styles.flex}>
            <DateTimeField label="End time" mode="time" value={endTime} onChange={setEndTime} />
          </View>
        </View>
      ) : null}

      <View style={styles.group}>
        <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>Category</Text>
        <ChoiceChips
          options={EVENT_CATEGORIES.map((item) => ({
            value: item.value,
            label: item.label,
            color: item.color,
          }))}
          selected={category}
          onSelect={(value) => setCategory(value as EventCategory)}
        />
      </View>

      <View style={styles.group}>
        <ToggleRow
          label="Reminder notification"
          description={`Notify me ${settings.defaultReminderTime} minutes before`}
          value={reminderEnabled}
          onValueChange={setReminderEnabled}
        />
      </View>

      {error ? <Text style={[styles.error, { color: theme.error }]}>{error}</Text> : null}

      <CustomButton
        title={saving ? 'Saving…' : eventId ? 'Save Changes' : 'Add Event'}
        onPress={save}
        disabled={saving}
        fullWidth
      />
      {eventId ? <CustomButton title="Delete Event" variant="ghost" onPress={remove} fullWidth /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16, paddingBottom: 48 },
  group: { gap: 8 },
  groupLabel: { fontSize: 14, fontWeight: '500' },
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  notes: { minHeight: 90, textAlignVertical: 'top' },
  error: { fontSize: 13, fontWeight: '500' },
});
