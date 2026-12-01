import { useAuth } from '@clerk/expo';
import { useQueryClient } from '@tanstack/react-query';
import { Redirect, Stack } from 'expo-router';
import { useEffect } from 'react';

import { ROUTES } from '@/constants/routes';
import { disconnectTrackingSocket } from '@/lib/tracking-socket';
import { useAuthStore } from '@/store/auth-store';

export default function ProtectedLayout() {
  const session = useAuthStore((s) => s.session);
  const signOutLocally = useAuthStore((s) => s.signOut);
  const queryClient = useQueryClient();
  const { isLoaded, isSignedIn } = useAuth();
  const signedOutInClerk = isLoaded && !isSignedIn;

  useEffect(() => {
    if (!signedOutInClerk || !session) return;
    signOutLocally();
    queryClient.clear();
    disconnectTrackingSocket();
  }, [signedOutInClerk, session, signOutLocally, queryClient]);

  if (!session || signedOutInClerk) return <Redirect href={ROUTES.login} />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
