import { router } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect, useState } from 'react';

import { ChoiceChips } from '@/components/ChoiceChips';
import { CustomButton } from '@/components/CustomButton';
import { CustomInput } from '@/components/CustomInput';
import { DateTimeField } from '@/components/DateTimeField';
import { ToggleRow } from '@/components/ToggleRow';
import { useAppTheme } from '@/context/ThemeContext';
import { classService } from '@/services/classService';
import type { NewClassData, ClassType } from '@/types/class';
import { WEEKDAYS, timeToMinutes } from '@/types/class';
import { parseDateKey, toDateKey } from '@/utils/dateTime';

interface ClassFormProps {
  classId?: string;
  duplicateId?: string;
}

export function ClassForm({ classId, duplicateId }: ClassFormProps) {
  const { theme } = useAppTheme();
  const sourceId = classId ?? duplicateId;
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [classType, setClassType] = useState<ClassType>('Lecture');
  const [days, setDays] = useState<number[]>([]);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [teacherName, setTeacherName] = useState('');
  const [room, setRoom] = useState('');
  const [repeatWeekly, setRepeatWeekly] = useState(true);
  const [startDate, setStartDate] = useState(toDateKey(new Date()));
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!sourceId) return;
    classService.getById(sourceId).then((routine) => {
      if (!routine) return;
      setCourseName(duplicateId ? `${routine.courseName} (Copy)` : routine.courseName);
      setCourseCode(routine.courseCode);
      setClassType(routine.classType);
      setDays(routine.daysOfWeek);
      setStartTime(routine.startTime);
      setEndTime(routine.endTime);
      setTeacherName(routine.teacherName);
      setRoom(routine.room);
      setRepeatWeekly(routine.repeatWeekly);
      setStartDate(routine.startDate);
      setEndDate(routine.endDate ?? '');
      setNotes(routine.notes);
    });
  }, [sourceId, duplicateId]);

  const toggleDay = (value: string) => {
    const day = Number(value);
    setDays((current) =>
      current.includes(day) ? current.filter((item) => item !== day) : [...current, day]
    );
  };

  const save = async () => {
    setError('');
    if (!courseName.trim()) {
      setError('Course name is required.');
      return;
    }
    if (days.length === 0) {
      setError('Select at least one weekday.');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setError('End time must be later than start time.');
      return;
    }
    if (endDate && endDate < startDate) {
      setError('End date must be after the start date.');
      return;
    }

    const data: NewClassData = {
      courseName,
      courseCode,
      daysOfWeek: repeatWeekly ? days : [parseDateKey(startDate).getDay()],
      startTime,
      endTime,
      classType,
      teacherName,
      room,
      repeatWeekly,
      startDate,
      endDate: endDate || null,
      notes,
    };

    setSaving(true);
    try {
      if (classId) await classService.update(classId, data);
      else await classService.create(data);
      router.back();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this class.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!classId) return;
    Alert.alert('Delete class?', 'This class will be removed from your routine.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await classService.delete(classId);
          router.back();
        },
      },
    ]);
  };

  const duplicate = () => {
    if (!classId) return;
    router.push({ pathname: '/class/add', params: { duplicateId: classId } });
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: theme.background }}
    >
      <CustomInput label="Course name *" value={courseName} onChangeText={setCourseName} placeholder="e.g. Database Management" />
      <CustomInput label="Course code" value={courseCode} onChangeText={setCourseCode} placeholder="e.g. CSE 3101" />
      <View style={styles.group}>
        <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>Class type</Text>
        <ChoiceChips
          options={[
            { value: 'Lecture', label: 'Lecture' },
            { value: 'Lab', label: 'Lab' },
          ]}
          selected={classType}
          onSelect={(value) => setClassType(value as ClassType)}
        />
      </View>

      <View style={styles.group}>
        <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>Weekdays *</Text>
        <ChoiceChips
          options={WEEKDAYS.map((day) => ({ value: String(day.key), label: day.short }))}
          selected={days.map(String)}
          onSelect={toggleDay}
          multiple
        />
      </View>

      <View style={styles.row}>
        <View style={styles.flex}>
          <DateTimeField label="Start time" mode="time" value={startTime} onChange={setStartTime} />
        </View>
        <View style={styles.flex}>
          <DateTimeField label="End time" mode="time" value={endTime} onChange={setEndTime} />
        </View>
      </View>

      <View style={styles.group}>
        <ToggleRow
          label="Repeat weekly"
          description="Show this class every week on the selected days."
          value={repeatWeekly}
          onValueChange={(value) => {
            setRepeatWeekly(value);
            if (!value) setDays([parseDateKey(startDate).getDay()]);
          }}
        />
      </View>

      <DateTimeField
        label="Start date"
        mode="date"
        value={startDate}
        onChange={(value) => {
          setStartDate(value);
          if (!repeatWeekly) setDays([parseDateKey(value).getDay()]);
        }}
      />
      <DateTimeField
        label="End date (optional)"
        mode="date"
        value={endDate}
        onChange={setEndDate}
        minimumDate={startDate}
      />
      {endDate ? (
        <CustomButton title="Clear end date" variant="ghost" fullWidth onPress={() => setEndDate('')} />
      ) : null}

      <CustomInput label="Teacher" value={teacherName} onChangeText={setTeacherName} placeholder="Optional" />
      <CustomInput label="Room" value={room} onChangeText={setRoom} placeholder="Optional" />
      <CustomInput
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        placeholder="Optional"
        multiline
        numberOfLines={3}
        style={styles.notes}
      />

      {error ? <Text style={[styles.error, { color: theme.error }]}>{error}</Text> : null}

      <CustomButton
        title={saving ? 'Saving…' : classId ? 'Save Changes' : 'Add Class'}
        onPress={save}
        disabled={saving}
        fullWidth
      />

      {classId ? (
        <View style={styles.actions}>
          <CustomButton title="Duplicate" variant="outline" onPress={duplicate} fullWidth={false} style={styles.flex} />
          <CustomButton title="Delete" variant="ghost" onPress={remove} fullWidth={false} style={styles.flex} />
        </View>
      ) : null}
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
  actions: { flexDirection: 'row', gap: 10 },
});
