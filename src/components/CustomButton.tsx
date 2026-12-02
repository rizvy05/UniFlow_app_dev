import { Text, TouchableOpacity, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import React from 'react';

import { useAppTheme } from '@/context/ThemeContext';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';

export type CustomButtonProps = {
  title: string;
  variant?: ButtonVariant;
  onPress?: () => void;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
} & PressableProps;

export function CustomButton({
  title,
  variant = 'primary',
  onPress,
  disabled = false,
  fullWidth = false,
  style,
  ...props
}: CustomButtonProps) {
  const { theme } = useAppTheme();

  const variants: Record<ButtonVariant, { background: string; text: string; border?: string }> = {
    primary: { background: theme.accent, text: '#FFFFFF' },
    secondary: { background: theme.surfaceElevated, text: theme.text },
    outline: { background: 'transparent', text: theme.accent, border: theme.accent },
    ghost: { background: 'transparent', text: theme.textSecondary },
  };

  const v = variants[variant];

  return (
    <TouchableOpacity
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      style={[
        styles.container,
        fullWidth && styles.fullWidth,
        {
          backgroundColor: disabled ? theme.textMuted : v.background,
          borderColor: v.border,
          borderWidth: v.border ? 1 : 0,
          borderRadius: 12,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
      {...props}
    >
      <Text style={[styles.text, { color: disabled ? theme.textMuted : v.text }]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  fullWidth: {
    width: '100%',
  },
  text: {
    fontSize: 16,
    fontWeight: 600,
    textAlign: 'center',
  },
});
