import { useLocalSearchParams } from 'expo-router';

import { EventForm } from '@/components/forms/EventForm';

export default function AddEventScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  return <EventForm initialDate={Array.isArray(date) ? date[0] : date} />;
}
