import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider, useAppTheme } from '@/context/ThemeContext';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { theme, isLoading } = useAppTheme();

  useEffect(() => {
    if (!isLoading) SplashScreen.hideAsync();
  }, [isLoading]);

  if (isLoading) return null;

  return (
    <>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.background },
          headerTintColor: theme.text,
          headerTitleStyle: { fontWeight: '600' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="class/add" options={{ title: 'Add Class' }} />
        <Stack.Screen name="class/edit/[id]" options={{ title: 'Edit Class' }} />
        <Stack.Screen name="reminder/add" options={{ title: 'Add Reminder' }} />
        <Stack.Screen name="reminder/edit/[id]" options={{ title: 'Edit Reminder' }} />
        <Stack.Screen name="event/add" options={{ title: 'Add Event' }} />
        <Stack.Screen name="event/edit/[id]" options={{ title: 'Edit Event' }} />
      </Stack>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
