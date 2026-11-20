import { Redirect, Stack } from 'expo-router';

import { HOME_BY_ROLE } from '@/constants/routes';
import { useAuthStore } from '@/store/auth-store';

// Commuter app (RBAC is enforced server-side; this only keeps drivers in their own app).
export default function CommuterLayout() {
  const role = useAuthStore((s) => s.session?.role);
  if (role && role !== 'commuter') return <Redirect href={HOME_BY_ROLE[role]} />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
