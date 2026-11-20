import { Redirect, Stack } from 'expo-router';

import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store/auth-store';

// Signed-in area. Mock session for now; Clerk's isSignedIn replaces it.
export default function ProtectedLayout() {
  const session = useAuthStore((s) => s.session);
  if (!session) return <Redirect href={ROUTES.login} />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
