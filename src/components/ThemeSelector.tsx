import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import React from 'react';

import { useAppTheme } from '@/context/ThemeContext';
import { APPEARANCE_MODES, ACCENT_COLORS } from '@/types/settings';

import type { AppearanceMode, AccentColor } from '@/types/settings';

export type ThemeSelectorProps = {
  onModeChange: (mode: AppearanceMode) => void;
  onAccentChange: (color: AccentColor) => void;
  currentMode: AppearanceMode;
  currentAccent: AccentColor;
};

export function ThemeSelector({
  onModeChange,
  onAccentChange,
  currentMode,
  currentAccent,
}: ThemeSelectorProps) {
  const { theme } = useAppTheme();

  return (
    <View style={styles.container}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Appearance Mode</Text>
        <View style={styles.modeRow}>
          {APPEARANCE_MODES.map((m) => {
            const isActive = currentMode === m.value;
            return (
              <TouchableOpacity
                key={m.value}
                onPress={() => onModeChange(m.value)}
                style={[
                  styles.modeButton,
                  isActive && styles.modeButtonActive,
                  {
                    backgroundColor: isActive ? theme.accent : theme.surfaceElevated,
                    borderColor: isActive ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text style={[styles.modeText, { color: isActive ? '#FFFFFF' : theme.text }]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Accent Color</Text>
        <View style={styles.accentRow}>
          {ACCENT_COLORS.map((c) => {
            const isActive = currentAccent === c.value;
            return (
              <TouchableOpacity
                key={c.value}
                onPress={() => onAccentChange(c.value)}
                style={[
                  styles.accentButton,
                  isActive && styles.accentButtonActive,
                  { backgroundColor: c.hex },
                ]}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 600,
  },
  modeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  modeButtonActive: {
    borderWidth: 2,
  },
  modeText: {
    fontSize: 13,
    fontWeight: 500,
  },
  accentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  accentButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  accentButtonActive: {
    transform: [{ scale: 1.1 }],
    borderWidth: 3,
  },
});
