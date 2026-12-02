import { useLocalSearchParams } from 'expo-router';

import { ClassForm } from '@/components/forms/ClassForm';

export default function AddClassScreen() {
  const { duplicateId } = useLocalSearchParams<{ duplicateId?: string }>();
  return <ClassForm duplicateId={Array.isArray(duplicateId) ? duplicateId[0] : duplicateId} />;
}
