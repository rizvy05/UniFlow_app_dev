import { useLocalSearchParams } from 'expo-router';

import { ReminderForm } from '@/components/forms/ReminderForm';

export default function EditReminderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReminderForm reminderId={Array.isArray(id) ? id[0] : id} />;
}
