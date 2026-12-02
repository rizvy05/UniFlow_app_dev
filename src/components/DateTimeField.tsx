import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';

import { CustomInput } from '@/components/CustomInput';
import { useAppTheme } from '@/context/ThemeContext';
import { formatDate, formatTime, parseDateKey, toDateKey } from '@/utils/dateTime';

interface DateTimeFieldProps {
  label: string;
  mode: 'date' | 'time';
  value: string;
  onChange: (value: string) => void;
  minimumDate?: string;
}

export function DateTimeField({ label, mode, value, onChange, minimumDate }: DateTimeFieldProps) {
  const { theme, settings } = useAppTheme();
  const [show, setShow] = useState(false);

  if (Platform.OS === 'web') {
    return (
      <CustomInput
        label={label}
        value={value}
        onChangeText={onChange}
        placeholder={mode === 'date' ? 'YYYY-MM-DD' : 'HH:mm'}
        autoCapitalize="none"
      />
    );
  }

  const date =
    mode === 'date'
      ? parseDateKey(value || toDateKey(new Date()))
      : new Date(2000, 0, 1, Number(value.split(':')[0] || 9), Number(value.split(':')[1] || 0));

  const handleChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS !== 'ios') setShow(false);
    if (event.type === 'dismissed' || !selected) return;
    onChange(mode === 'date' ? toDateKey(selected) : `${String(selected.getHours()).padStart(2, '0')}:${String(selected.getMinutes()).padStart(2, '0')}`);
  };

  const display =
    mode === 'date'
      ? formatDate(value)
      : formatTime(value, settings.timeFormat);

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <Pressable
        onPress={() => setShow(true)}
        style={[styles.field, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
      >
        <Text style={[styles.value, { color: value ? theme.text : theme.textMuted }]}>
          {display || (mode === 'date' ? 'Select date' : 'Select time')}
        </Text>
      </Pressable>
      {show && (
        <View style={styles.pickerWrap}>
          <DateTimePicker
            value={date}
            mode={mode}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleChange}
            minimumDate={mode === 'date' && minimumDate ? parseDateKey(minimumDate) : undefined}
            themeVariant={theme.mode === 'dark' ? 'dark' : 'light'}
          />
          {Platform.OS === 'ios' && (
            <Pressable onPress={() => setShow(false)} style={styles.done}>
              <Text style={{ color: theme.accent, fontWeight: '600' }}>Done</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: { fontSize: 14, fontWeight: '500' },
  field: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 15 },
  value: { fontSize: 16 },
  pickerWrap: { backgroundColor: '#FFFFFF', borderRadius: 12, overflow: 'hidden' },
  done: { alignItems: 'flex-end', padding: 12 },
});
