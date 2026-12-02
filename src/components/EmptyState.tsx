import { StyleSheet, Text, View } from 'react-native';

import { CustomButton } from '@/components/CustomButton';
import { useAppTheme } from '@/context/ThemeContext';

export type EmptyStateProps = {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: {
    label: string;
    onPress: () => void;
  };
};

export function EmptyState({ title, subtitle, icon, action }: EmptyStateProps) {
  const { theme } = useAppTheme();

  return (
    <View style={styles.container}>
      {icon && <View style={styles.iconWrapper}>{icon}</View>}
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      {subtitle && (
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
      )}
      {action && (
        <CustomButton
          title={action.label}
          onPress={action.onPress}
          fullWidth={false}
          style={styles.action}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 28 },
  iconWrapper: { marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '600', textAlign: 'center', marginBottom: 6 },
  subtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 16 },
  action: { minWidth: 140 },
});
