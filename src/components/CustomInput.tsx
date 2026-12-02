import { View, Text, TextInput as RNTextInput, StyleSheet, type TextInputProps } from 'react-native';
import React from 'react';

import { useAppTheme } from '@/context/ThemeContext';

export type CustomInputProps = {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: string;
  secureTextEntry?: boolean;
  error?: string;
  multiline?: boolean;
  numberOfLines?: number;
} & TextInputProps;

export function CustomInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
  error,
  multiline = false,
  numberOfLines = 1,
  style: inputStyle,
  ...props
}: CustomInputProps) {
  const { theme } = useAppTheme();

  const hasError = !!error;

  return (
    <View style={styles.container}>
      {label && (
        <Text style={[styles.label, { color: hasError ? theme.error : theme.textSecondary }]}>
          {label}
        </Text>
      )}
      <RNTextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        multiline={multiline}
        numberOfLines={numberOfLines}
        style={[styles.input, {
          backgroundColor: theme.surfaceElevated,
          color: theme.text,
          borderColor: hasError ? theme.error : theme.border,
          borderWidth: 1,
          borderRadius: 12,
        }, inputStyle]}
        {...props}
      />
      {error && (
        <Text style={[styles.error, { color: theme.error }]}>{error}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: 500,
    marginBottom: 2,
  },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 12,
    fontSize: 16,
    minHeight: 52,
    textAlignVertical: 'center',
  },
  error: {
    fontSize: 12,
    fontWeight: 500,
    marginTop: 2,
  },
});
