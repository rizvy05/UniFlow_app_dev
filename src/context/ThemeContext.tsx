import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance } from 'react-native';

import { createTheme, type Theme } from '@/constants/colors';
import { storageService } from '@/services/storageService';
import type { AppSettings, AppearanceMode, AccentColor } from '@/types/settings';
import { DEFAULT_SETTINGS } from '@/types/settings';

interface ThemeContextType {
  theme: Theme;
  settings: AppSettings;
  appearanceMode: AppearanceMode;
  accentColor: AccentColor;
  setAppearanceMode: (mode: AppearanceMode) => void;
  setAccentColor: (color: AccentColor) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  refreshSettings: () => Promise<void>;
  isLoading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [systemScheme, setSystemScheme] = useState<'light' | 'dark'>(() =>
    Appearance.getColorScheme() === 'dark' ? 'dark' : 'light'
  );

  useEffect(() => {
    let active = true;
    storageService
      .getSettings()
      .then((stored) => {
        if (active) setSettings({ ...DEFAULT_SETTINGS, ...stored });
      })
      .catch(() => {
        if (active) setSettings(DEFAULT_SETTINGS);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(colorScheme === 'dark' ? 'dark' : 'light');
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (isLoading) return;
    storageService.saveSettings(settings).catch(() => undefined);
  }, [settings, isLoading]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((previous) => ({ ...previous, ...patch }));
  }, []);

  const setAppearanceMode = useCallback(
    (mode: AppearanceMode) => updateSettings({ appearanceMode: mode }),
    [updateSettings]
  );

  const setAccentColor = useCallback(
    (color: AccentColor) => updateSettings({ accentColor: color }),
    [updateSettings]
  );

  const refreshSettings = useCallback(async () => {
    const stored = await storageService.getSettings();
    setSettings({ ...DEFAULT_SETTINGS, ...stored });
  }, []);

  const theme = useMemo(
    () => createTheme(settings.appearanceMode, settings.accentColor, systemScheme),
    [settings.appearanceMode, settings.accentColor, systemScheme]
  );

  const value = useMemo<ThemeContextType>(
    () => ({
      theme,
      settings,
      appearanceMode: settings.appearanceMode,
      accentColor: settings.accentColor,
      setAppearanceMode,
      setAccentColor,
      updateSettings,
      refreshSettings,
      isLoading,
    }),
    [
      theme,
      settings,
      setAppearanceMode,
      setAccentColor,
      updateSettings,
      refreshSettings,
      isLoading,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useAppTheme must be used within a ThemeProvider');
  return context;
}

export default ThemeContext;
