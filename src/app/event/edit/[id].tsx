import { useLocalSearchParams } from 'expo-router';

import { EventForm } from '@/components/forms/EventForm';

export default function EditEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EventForm eventId={Array.isArray(id) ? id[0] : id} />;
}
