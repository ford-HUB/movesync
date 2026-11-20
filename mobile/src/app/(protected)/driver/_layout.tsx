import { Redirect, Stack } from 'expo-router';

import { HOME_BY_ROLE } from '@/constants/routes';
import { useAuthStore } from '@/store/auth-store';

// Driver app (RBAC is enforced server-side; this only keeps commuters in their own app).
export default function DriverLayout() {
  const role = useAuthStore((s) => s.session?.role);
  if (role && role !== 'driver') return <Redirect href={HOME_BY_ROLE[role]} />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
