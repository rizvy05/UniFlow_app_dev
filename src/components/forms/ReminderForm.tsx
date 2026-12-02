import { router } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect, useState } from 'react';

import { ChoiceChips } from '@/components/ChoiceChips';
import { CustomButton } from '@/components/CustomButton';
import { CustomInput } from '@/components/CustomInput';
import { DateTimeField } from '@/components/DateTimeField';
import { useAppTheme } from '@/context/ThemeContext';
import { notificationService } from '@/services/notificationService';
import { reminderService } from '@/services/reminderService';
import type { NewReminderData, ReminderPriority, ReminderRepeat } from '@/types/reminder';
import {
  REMINDER_CATEGORIES,
  REMINDER_PRIORITY_OPTIONS,
  REMINDER_REPEAT_OPTIONS,
} from '@/types/reminder';
import { toDateKey } from '@/utils/dateTime';

interface ReminderFormProps {
  reminderId?: string;
}

export function ReminderForm({ reminderId }: ReminderFormProps) {
  const { theme, settings } = useAppTheme();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(toDateKey(new Date()));
  const [time, setTime] = useState('09:00');
  const [repeat, setRepeat] = useState<ReminderRepeat>('Never');
  const [priority, setPriority] = useState<ReminderPriority>('Medium');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!reminderId) return;
    reminderService.getById(reminderId).then((reminder) => {
      if (!reminder) return;
      setTitle(reminder.title);
      setCategory(reminder.category);
      setDate(reminder.date);
      setTime(reminder.time);
      setRepeat(reminder.repeat);
      setPriority(reminder.priority);
      setNotes(reminder.notes);
    });
  }, [reminderId]);

  const save = async () => {
    setError('');
    if (!title.trim()) {
      setError('Reminder title is required.');
      return;
    }

    const data: NewReminderData = { title, category, date, time, repeat, priority, notes };
    setSaving(true);
    try {
      const existing = reminderId ? await reminderService.getById(reminderId) : null;
      if (existing?.notificationIdentifier) {
        await notificationService.cancel(existing.notificationIdentifier);
      }
      const saved = reminderId
        ? await reminderService.update(reminderId, data)
        : await reminderService.create(data);

      if (settings.notificationsEnabled) {
        const identifier = await notificationService.scheduleForReminder(saved);
        await reminderService.setNotificationIdentifier(saved.id, identifier);
      }
      router.back();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this reminder.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!reminderId) return;
    Alert.alert('Delete reminder?', 'This reminder and its notification will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const existing = await reminderService.getById(reminderId);
          if (existing) await notificationService.cancel(existing.notificationIdentifier);
          await reminderService.delete(reminderId);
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
      <CustomInput label="Title *" value={title} onChangeText={setTitle} placeholder="e.g. Practice React.js" />

      <View style={styles.group}>
        <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>Category</Text>
        <ChoiceChips
          options={[{ value: '', label: 'None' }, ...REMINDER_CATEGORIES]}
          selected={category}
          onSelect={setCategory}
        />
      </View>

      <DateTimeField label="Date *" mode="date" value={date} onChange={setDate} />
      <DateTimeField label="Time *" mode="time" value={time} onChange={setTime} />

      <View style={styles.group}>
        <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>Repeat</Text>
        <ChoiceChips
          options={REMINDER_REPEAT_OPTIONS}
          selected={repeat}
          onSelect={(value) => setRepeat(value as ReminderRepeat)}
        />
      </View>

      <View style={styles.group}>
        <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>Priority</Text>
        <ChoiceChips
          options={REMINDER_PRIORITY_OPTIONS.map((item) => ({
            value: item.value,
            label: item.label,
            color: item.color,
          }))}
          selected={priority}
          onSelect={(value) => setPriority(value as ReminderPriority)}
        />
      </View>

      <CustomInput
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        placeholder="Optional details"
        multiline
        numberOfLines={3}
        style={styles.notes}
      />

      {error ? <Text style={[styles.error, { color: theme.error }]}>{error}</Text> : null}

      <CustomButton
        title={saving ? 'Saving…' : reminderId ? 'Save Changes' : 'Add Reminder'}
        onPress={save}
        disabled={saving}
        fullWidth
      />
      {reminderId ? <CustomButton title="Delete Reminder" variant="ghost" onPress={remove} fullWidth /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16, paddingBottom: 48 },
  group: { gap: 8 },
  groupLabel: { fontSize: 14, fontWeight: '500' },
  notes: { minHeight: 90, textAlignVertical: 'top' },
  error: { fontSize: 13, fontWeight: '500' },
});
