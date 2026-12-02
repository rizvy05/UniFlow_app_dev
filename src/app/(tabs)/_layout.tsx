import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { UniFlowIcons, type IconName } from '@/components/lucide-icons';
import { useAppTheme } from '@/context/ThemeContext';

function tabIcon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    const Icon = UniFlowIcons[name];
    return <Icon color={typeof color === 'string' ? color : '#000000'} size={size} />;
  };
}

export default function TabsLayout() {
  const { theme } = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen
        name="calendar"
        options={{ title: 'Calendar', tabBarIcon: tabIcon('calendar') }}
      />
      <Tabs.Screen name="routine" options={{ title: 'Routine', tabBarIcon: tabIcon('clock') }} />
      <Tabs.Screen
        name="reminders"
        options={{ title: 'Reminders', tabBarIcon: tabIcon('bell') }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Settings', tabBarIcon: tabIcon('settings') }}
      />
    </Tabs>
  );
}
