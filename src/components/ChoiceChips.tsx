import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/context/ThemeContext';

export interface ChipOption {
  value: string;
  label: string;
  color?: string;
}

interface ChoiceChipsProps {
  options: ChipOption[];
  selected: string | string[];
  onSelect: (value: string) => void;
  multiple?: boolean;
}

export function ChoiceChips({ options, selected, onSelect, multiple = false }: ChoiceChipsProps) {
  const { theme } = useAppTheme();
  const selectedValues = Array.isArray(selected) ? selected : [selected];

  return (
    <View style={styles.row}>
      {options.map((option) => {
        const active = selectedValues.includes(option.value);
        return (
          <Pressable
            key={option.value}
            onPress={() => onSelect(option.value)}
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: active }}
            style={[
              styles.chip,
              {
                backgroundColor: active ? theme.accent : theme.surfaceElevated,
                borderColor: active ? theme.accent : theme.border,
              },
            ]}
          >
            {option.color && <View style={[styles.dot, { backgroundColor: option.color }]} />}
            <Text style={[styles.label, { color: active ? '#FFFFFF' : theme.text }]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  label: { fontSize: 13, fontWeight: '500' },
});
