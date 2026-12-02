import { Platform } from 'react-native';

import type { AppearanceMode, AccentColor } from '@/types/settings';

/**
 * UniFlow Design System - Theme Configuration
 *
 * Supports 4 appearance modes: light, dark, lavender, system
 * Supports 8 accent colors: indigo, blue, purple, green, rose, orange, teal
 */

export const SPACING = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BORDER_RADIUS = {
  small: 8,
  medium: 12,
  large: 16,
  extraLarge: 20,
  pill: 999,
} as const;

export const BOTTOM_TAB_INSET = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MAX_CONTENT_WIDTH = 800;

// Accent color hex values
export const ACCENT_COLORS: Record<AccentColor, string> = {
  indigo: '#4F46E5',
  blue: '#2563EB',
  purple: '#9333EA',
  green: '#16A34A',
  rose: '#E11D48',
  orange: '#EA580C',
  teal: '#0D9488',
};

// Base appearance mode colors (without accent applied)
export const MODE_COLORS: Record<'light' | 'dark' | 'lavender', Record<string, string>> = {
  light: {
    background: '#FFFFFF',
    surface: '#F8FAFC',
    surfaceElevated: '#FFFFFF',
    border: '#E2E8F0',
    text: '#0F172A',
    textSecondary: '#64748B',
    textMuted: '#94A3B8',
    inverse: '#FFFFFF',
  },
  dark: {
    background: '#020617',
    surface: '#0F172A',
    surfaceElevated: '#1E293B',
    border: '#334155',
    text: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    inverse: '#020617',
  },
  lavender: {
    background: '#FAF5FF',
    surface: '#F3E8FF',
    surfaceElevated: '#FFFFFF',
    border: '#E9D5FF',
    text: '#4C1D69',
    textSecondary: '#7E2F8E',
    textMuted: '#A78BFA',
    inverse: '#4C1D69',
  },
};

// Resolve the effective mode when 'system' is selected
export function resolveAppearanceMode(mode: AppearanceMode, systemScheme: 'light' | 'dark' | null): 'light' | 'dark' | 'lavender' {
  if (mode === 'system') {
    return systemScheme === 'dark' ? 'dark' : 'light';
  }
  return mode;
}

// Build the full theme object for a given mode + accent color
export interface Theme {
  mode: 'light' | 'dark' | 'lavender';
  accent: string;
  accentLight: string;
  accentDark: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  inverse: string;
  success: string;
  warning: string;
  error: string;
  spacing: typeof SPACING;
  borderRadius: typeof BORDER_RADIUS;
}

function lightenColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.min(255, (num >> 16) + amt);
  const G = Math.min(255, ((num >> 8) & 0x00ff) + amt);
  const B = Math.min(255, (num & 0x00ff) + amt);
  return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
}

function darkenColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.max(0, (num >> 16) - amt);
  const G = Math.max(0, ((num >> 8) & 0x00ff) - amt);
  const B = Math.max(0, (num & 0x00ff) - amt);
  return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
}

export function createTheme(
  mode: AppearanceMode,
  accentColor: AccentColor,
  systemScheme: 'light' | 'dark' | null
): Theme {
  const resolvedMode = resolveAppearanceMode(mode, systemScheme);
  const base = MODE_COLORS[resolvedMode];
  const accent = ACCENT_COLORS[accentColor];
  const accentLight = lightenColor(accent, 20);
  const accentDark = darkenColor(accent, 20);

  return {
    mode: resolvedMode,
    accent,
    accentLight,
    accentDark,
    background: base.background,
    surface: base.surface,
    surfaceElevated: base.surfaceElevated,
    border: base.border,
    text: base.text,
    textSecondary: base.textSecondary,
    textMuted: base.textMuted,
    inverse: base.inverse,
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    spacing: SPACING,
    borderRadius: BORDER_RADIUS,
  };
}
