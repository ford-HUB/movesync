import { Stack } from 'expo-router';

import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store/auth-store';

// Signed-out screens. First-launch onboarding is only reachable until it's completed; once
// the flag flips, those screens drop out of history and the user lands on Entry.
// The "redirect signed-in users" guard is added with Clerk.
export default function AuthLayout() {
  const hasCompletedOnboarding = useAuthStore((s) => s.hasCompletedOnboarding);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!hasCompletedOnboarding} redirectTo={ROUTES.entry}>
        <Stack.Screen name="welcome" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="get-started" />
      </Stack.Protected>
      <Stack.Screen name="entry" />
    </Stack>
  );
}
