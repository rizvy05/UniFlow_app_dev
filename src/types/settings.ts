export type AppearanceMode = 'light' | 'dark' | 'lavender' | 'system';

export type AccentColor =
  | 'indigo'
  | 'blue'
  | 'purple'
  | 'green'
  | 'rose'
  | 'orange'
  | 'teal';

export interface AppSettings {
  displayName: string;
  university: string;
  department: string;
  profileImageUri?: string;
  appearanceMode: AppearanceMode;
  accentColor: AccentColor;
  timeFormat: '12' | '24';
  notificationsEnabled: boolean;
  defaultReminderTime: number; // minutes before
}

export const DEFAULT_SETTINGS: AppSettings = {
  displayName: '',
  university: '',
  department: '',
  profileImageUri: '',
  appearanceMode: 'system',
  accentColor: 'indigo',
  timeFormat: '12',
  notificationsEnabled: true,
  defaultReminderTime: 10,
};

export const APPEARANCE_MODES: Array<{ value: AppearanceMode; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'lavender', label: 'Lavender' },
  { value: 'system', label: 'System Default' },
];

export const ACCENT_COLORS: Array<{
  value: AccentColor;
  label: string;
  hex: string;
}> = [
  { value: 'indigo', label: 'Indigo', hex: '#4F46E5' },
  { value: 'blue', label: 'Blue', hex: '#2563EB' },
  { value: 'purple', label: 'Purple', hex: '#9333EA' },
  { value: 'green', label: 'Green', hex: '#16A34A' },
  { value: 'rose', label: 'Rose', hex: '#E11D48' },
  { value: 'orange', label: 'Orange', hex: '#EA580C' },
  { value: 'teal', label: 'Teal', hex: '#0D9488' },
];

export function getAccentColorHex(value: AccentColor): string {
  const color = ACCENT_COLORS.find((c) => c.value === value);
  return color ? color.hex : '#4F46E5';
}
