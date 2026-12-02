import * as DocumentPicker from 'expo-document-picker';
import { Code2, UserRound, Camera, Building2, Bell, Palette, Info, RotateCcw } from 'lucide-react-native';
import { Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useState, type ReactNode } from 'react';

import { ChoiceChips } from '@/components/ChoiceChips';
import { CustomButton } from '@/components/CustomButton';
import { CustomInput } from '@/components/CustomInput';
import { ThemeSelector } from '@/components/ThemeSelector';
import { ToggleRow } from '@/components/ToggleRow';
import { useAppTheme } from '@/context/ThemeContext';
import { calendarService } from '@/services/calendarService';
import { classService } from '@/services/classService';
import { notificationService } from '@/services/notificationService';
import { reminderService } from '@/services/reminderService';
import { backupService } from '@/services/backupService';
import { DEFAULT_SETTINGS } from '@/types/settings';

export default function SettingsScreen() {
  const { theme, settings, appearanceMode, accentColor, setAppearanceMode, setAccentColor, updateSettings, refreshSettings } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [displayName, setDisplayName] = useState(settings.displayName);
  const [university, setUniversity] = useState(settings.university);
  const [department, setDepartment] = useState(settings.department);
  const [profileImageUri, setProfileImageUri] = useState(settings.profileImageUri ?? '');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDisplayName(settings.displayName);
    setUniversity(settings.university);
    setDepartment(settings.department);
    setProfileImageUri(settings.profileImageUri ?? '');
  }, [settings.displayName, settings.university, settings.department, settings.profileImageUri]);

  const saveProfile = () => {
    updateSettings({ displayName: displayName.trim(), university: university.trim(), department: department.trim(), profileImageUri });
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  };

  const choosePhoto = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['image/*'], copyToCacheDirectory: true, multiple: false });
      if (!result.canceled && result.assets[0]?.uri) setProfileImageUri(result.assets[0].uri);
    } catch {
      Alert.alert('Unable to open photos', 'Please try choosing an image again.');
    }
  };

  const scheduleAllNotifications = async (minutesBefore = settings.defaultReminderTime) => {
    await notificationService.cancelAll();
    const [allReminders, allEvents] = await Promise.all([reminderService.getAll(), calendarService.getAll()]);
    for (const reminder of allReminders) {
      if (reminder.isCompleted) continue;
      const identifier = await notificationService.scheduleForReminder(reminder);
      await reminderService.setNotificationIdentifier(reminder.id, identifier);
    }
    for (const event of allEvents) {
      if (!event.reminderEnabled) continue;
      const identifier = await notificationService.scheduleForEvent(event, minutesBefore);
      await calendarService.setNotificationIdentifier(event.id, identifier);
    }
  };

  const toggleNotifications = async (value: boolean) => {
    if (value) {
      const granted = await notificationService.initialize();
      if (!granted) {
        Alert.alert('Notifications blocked', 'Allow notifications for UniFlow in your device settings to receive reminder alerts.');
        return;
      }
      await scheduleAllNotifications();
    } else await notificationService.cancelAll();
    updateSettings({ notificationsEnabled: value });
  };

  const resetData = () => {
    Alert.alert('Reset all data?', 'Classes, events, reminders and settings will be deleted permanently.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: async () => {
        await backupService.resetAllData();
        await notificationService.cancelAll();
        await Promise.all([classService.reload(), calendarService.reload(), reminderService.reload()]);
        await refreshSettings();
        setDisplayName(DEFAULT_SETTINGS.displayName); setUniversity(DEFAULT_SETTINGS.university); setDepartment(DEFAULT_SETTINGS.department); setProfileImageUri('');
        Alert.alert('Reset complete', 'UniFlow has been restored to its default state.');
      } },
    ]);
  };

  const initials = (displayName.trim() || 'Student').split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 36 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.heading}>
          <Text style={[styles.title, { color: theme.text }]}>Settings</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>Your profile and app preferences</Text>
        </View>

        <View style={[styles.profileCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.profileTop}>
            <Pressable onPress={choosePhoto} accessibilityRole="button" accessibilityLabel="Choose profile photo" style={[styles.avatar, { backgroundColor: theme.surfaceElevated, borderColor: theme.accent }]}>
              {profileImageUri ? <Image source={{ uri: profileImageUri }} style={styles.avatarImage} /> : <Text style={[styles.avatarInitials, { color: theme.accent }]}>{initials || 'U'}</Text>}
              <View style={[styles.cameraBadge, { backgroundColor: theme.accent, borderColor: theme.surface }]}><Camera size={14} color="#FFFFFF" /></View>
            </Pressable>
            <View style={styles.profileIntro}>
              <Text style={[styles.eyebrow, { color: theme.textMuted }]}>STUDENT PROFILE</Text>
              <Text style={[styles.profileName, { color: theme.text }]} numberOfLines={2}>{displayName.trim() || 'Your Name'}</Text>
              <Text style={[styles.profileMeta, { color: theme.textSecondary }]} numberOfLines={2}>{department || 'Your department'}</Text>
              <Pressable onPress={choosePhoto}><Text style={[styles.changePhoto, { color: theme.accent }]}>Change profile photo</Text></Pressable>
            </View>
          </View>
          <View style={[styles.profileDivider, { backgroundColor: theme.border }]} />
          <View style={styles.profileInfoRow}>
            <Building2 size={17} color={theme.textMuted} />
            <Text style={[styles.profileInfo, { color: theme.textSecondary }]} numberOfLines={2}>{university || 'Add your university'}</Text>
          </View>
        </View>

        <Section title="Personal Information" icon={<UserRound size={18} color={theme.accent} />} theme={theme}>
          <CustomInput label="Display Name" placeholder="Enter your name" value={displayName} onChangeText={setDisplayName} />
          <CustomInput label="University" placeholder="Your university name" value={university} onChangeText={setUniversity} />
          <CustomInput label="Department" placeholder="e.g. Computer Science & Engineering" value={department} onChangeText={setDepartment} />
          <CustomButton title={saved ? 'Profile Saved' : 'Save Profile'} onPress={saveProfile} fullWidth />
        </Section>

        <Section title="Appearance" icon={<Palette size={18} color={theme.accent} />} theme={theme}>
          <ThemeSelector currentMode={appearanceMode} currentAccent={accentColor} onModeChange={setAppearanceMode} onAccentChange={setAccentColor} />
        </Section>

        <Section title="Notifications" icon={<Bell size={18} color={theme.accent} />} theme={theme}>
          <ToggleRow label="Enable reminders" description="Receive local alerts for reminders and events." value={settings.notificationsEnabled} onValueChange={toggleNotifications} />
          <View style={styles.group}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Default reminder time</Text>
            <ChoiceChips options={[{ value: '5', label: '5 min' }, { value: '10', label: '10 min' }, { value: '15', label: '15 min' }, { value: '30', label: '30 min' }]} selected={String(settings.defaultReminderTime)} onSelect={(value) => { updateSettings({ defaultReminderTime: Number(value) }); if (settings.notificationsEnabled) scheduleAllNotifications(Number(value)).catch(() => undefined); }} />
          </View>
          <View style={styles.group}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Time format</Text>
            <ChoiceChips options={[{ value: '12', label: '12-hour' }, { value: '24', label: '24-hour' }]} selected={settings.timeFormat} onSelect={(value) => updateSettings({ timeFormat: value as '12' | '24' })} />
          </View>
        </Section>

        <Section title="About UniFlow" icon={<Info size={18} color={theme.accent} />} theme={theme}>
          <View style={[styles.aboutCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.aboutHeader}>
              <Image source={require('../../../assets/images/icon.png')} style={styles.aboutLogo} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.aboutName, { color: theme.text }]}>UniFlow</Text>
                <Text style={[styles.aboutTagline, { color: theme.textSecondary }]}>Your Campus. Your Time. Your Flow.</Text>
              </View>
              <Text style={[styles.version, { color: theme.textMuted }]}>v1.0.0</Text>
            </View>
            <Text style={[styles.aboutDescription, { color: theme.textSecondary }]}>An offline-first planner for university class routines, calendar events and everyday reminders.</Text>
            <View style={[styles.profileDivider, { backgroundColor: theme.border }]} />
            <Pressable style={styles.developerRow} onPress={() => Linking.openURL('https://github.com/rizvy05').catch(() => Alert.alert('Unable to open GitHub', 'Please try again.'))}>
              <Code2 size={19} color={theme.text} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.developerLabel, { color: theme.textMuted }]}>Developed by</Text>
                <Text style={[styles.developerName, { color: theme.text }]}>rizvy05</Text>
              </View>
              <Text style={{ color: theme.accent, fontWeight: '600' }}>GitHub ↗</Text>
            </Pressable>
          </View>
        </Section>

        <Pressable onPress={resetData} style={[styles.resetButton, { borderColor: theme.border }]}>
          <RotateCcw size={16} color={theme.error} />
          <Text style={[styles.resetText, { color: theme.error }]}>Reset all app data</Text>
        </Pressable>
        <Text style={[styles.footer, { color: theme.textMuted }]}>Made for a smoother university life.</Text>
      </ScrollView>
    </View>
  );
}

function Section({ title, icon, theme, children }: { title: string; icon: React.ReactNode; theme: any; children: ReactNode }) {
  return <View style={styles.section}><View style={styles.sectionHeading}>{icon}<Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text></View><View style={styles.sectionBody}>{children}</View></View>;
}

const styles = StyleSheet.create({
  container: { flex: 1 }, content: { paddingHorizontal: 20, paddingBottom: 36, gap: 22 }, heading: { gap: 4 }, title: { fontSize: 28, fontWeight: '800' }, subtitle: { fontSize: 14 },
  profileCard: { borderWidth: 1, borderRadius: 22, padding: 18, gap: 16 }, profileTop: { flexDirection: 'row', alignItems: 'center', gap: 16 }, avatar: { width: 82, height: 82, borderRadius: 41, borderWidth: 2, alignItems: 'center', justifyContent: 'center' }, avatarImage: { width: 78, height: 78, borderRadius: 39 }, avatarInitials: { fontSize: 25, fontWeight: '800' }, cameraBadge: { position: 'absolute', right: -2, bottom: -1, width: 27, height: 27, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2 }, profileIntro: { flex: 1, gap: 3 }, eyebrow: { fontSize: 10, letterSpacing: 1.1, fontWeight: '800' }, profileName: { fontSize: 20, fontWeight: '800' }, profileMeta: { fontSize: 13 }, changePhoto: { fontSize: 12, fontWeight: '700', marginTop: 3 }, profileDivider: { height: 1, width: '100%' }, profileInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 9 }, profileInfo: { fontSize: 13, flex: 1 },
  section: { gap: 12 }, sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 9 }, sectionTitle: { fontSize: 17, fontWeight: '700' }, sectionBody: { gap: 14 }, group: { gap: 9 }, label: { fontSize: 13, fontWeight: '600' }, aboutCard: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 14 }, aboutHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 }, aboutLogo: { width: 52, height: 52, borderRadius: 13 }, aboutName: { fontSize: 18, fontWeight: '800' }, aboutTagline: { fontSize: 11, marginTop: 2 }, version: { fontSize: 11, fontWeight: '600' }, aboutDescription: { fontSize: 13, lineHeight: 19 }, developerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 2 }, developerLabel: { fontSize: 11 }, developerName: { fontSize: 14, fontWeight: '700', marginTop: 1 }, resetButton: { borderWidth: 1, borderRadius: 13, padding: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9 }, resetText: { fontSize: 13, fontWeight: '700' }, footer: { textAlign: 'center', fontSize: 11, paddingBottom: 8 },
});
