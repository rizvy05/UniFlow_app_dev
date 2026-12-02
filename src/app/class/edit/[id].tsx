import { useLocalSearchParams } from 'expo-router';

import { ClassForm } from '@/components/forms/ClassForm';

export default function EditClassScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ClassForm classId={Array.isArray(id) ? id[0] : id} />;
}
