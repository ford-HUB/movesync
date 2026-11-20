import { router } from 'expo-router';

import { HOME_BY_ROLE, ROUTES } from '@/constants/routes';
import type { SignInResult } from '@/services/auth-service';
import { useAuthStore } from '@/store/auth-store';

/** Store the mock session and open the right app (pending drivers see their review status). */
export function completeSignIn({ userId, role, method }: SignInResult) {
  const { signIn, driverRegistrationSubmittedAt } = useAuthStore.getState();
  signIn({ userId, role, method });
  if (role === 'driver' && driverRegistrationSubmittedAt) {
    router.replace(ROUTES.driverRegistrationStatus);
  } else {
    router.replace(HOME_BY_ROLE[role]);
  }
}
