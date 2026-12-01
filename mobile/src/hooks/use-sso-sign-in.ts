import { useClerk } from '@clerk/expo';
import { useSSO } from '@clerk/expo/experimental';
import { useMutation } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { clerkErrorMessage } from '@/lib/clerk-error';
import { ApiError } from '@/services/api-client';
import { authService } from '@/services/auth-service';
import type { SsoStrategy } from '@/types/user';

WebBrowser.maybeCompleteAuthSession();

export type SsoOutcome =
  | { kind: 'signed-in'; userId: string }
  | { kind: 'needs-profile' }
  | { kind: 'cancelled' };

const PROVIDER_LABEL: Record<SsoStrategy, string> = {
  oauth_google: 'Google',
  oauth_facebook: 'Facebook',
};

function useWarmUpBrowser() {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);
}

export function useSsoSignIn() {
  useWarmUpBrowser();
  const clerk = useClerk();
  const { startSSOFlow } = useSSO();

  return useMutation({
    mutationFn: async (strategy: SsoStrategy): Promise<SsoOutcome> => {
      if (clerk.session) await clerk.signOut();

      let result: Awaited<ReturnType<typeof startSSOFlow>>;
      try {
        result = await startSSOFlow({ strategy });
      } catch (error) {
        throw new Error(clerkErrorMessage(error, `${PROVIDER_LABEL[strategy]} sign-in failed. Please try again.`));
      }

      const { authSessionResult, createdSessionId, signIn, signUp } = result;
      if (authSessionResult?.type !== 'success') return { kind: 'cancelled' };

      const isNewUser = signIn?.firstFactorVerification.status === 'transferable';
      if (isNewUser) {
        if (signUp?.missingFields.includes('email_address')) {
          throw new Error(
            `Your ${PROVIDER_LABEL[strategy]} account didn't share an email address. Sign up with email instead.`
          );
        }
        if (createdSessionId || signUp?.status === 'missing_requirements') return { kind: 'needs-profile' };
      } else if (clerk.session) {
        const token = await clerk.session.getToken();
        if (!token) throw new Error('Your session could not be started. Please try again.');
        try {
          const { registered } = await authService.verifySsoSignIn(token);
          if (!registered) return { kind: 'needs-profile' };
        } catch (error) {
          if (error instanceof ApiError && error.status === 403) await clerk.signOut();
          throw error;
        }
        return { kind: 'signed-in', userId: clerk.session.user.id };
      }

      throw new Error(`${PROVIDER_LABEL[strategy]} sign-in could not be completed. Please try again.`);
    },
  });
}
