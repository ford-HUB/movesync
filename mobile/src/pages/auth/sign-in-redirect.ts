import { router } from 'expo-router';

import { HOME_BY_ROLE, ROUTES } from '@/constants/routes';
import type { SignInResult } from '@/services/auth-service';
import { useAuthStore } from '@/store/auth-store';

export function completeSignIn({ userId, role, method, preferredRole = 'commuter' }: SignInResult) {
  if (!role && preferredRole === 'driver') {
    router.replace(ROUTES.driverPersonal);
    return;
  }
  const resolved = role ?? preferredRole;
  useAuthStore.getState().signIn({ userId, role: resolved, method });
  router.replace(HOME_BY_ROLE[resolved]);
}
