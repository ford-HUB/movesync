import { useClerk, useSignUp } from '@clerk/expo';
import { useMutation } from '@tanstack/react-query';

import { throwIfClerkError } from '@/lib/clerk-error';

export type AccountSignUpInput = { email: string; username: string; password: string; legalAccepted: boolean };

export function useAccountSignUp() {
  const clerk = useClerk();
  const { signUp } = useSignUp();

  const start = useMutation({
    mutationFn: async (input: AccountSignUpInput) => {
      if (clerk.session) await clerk.signOut();
      throwIfClerkError(
        (
          await signUp.password({
            emailAddress: input.email,
            username: input.username,
            password: input.password,
            legalAccepted: input.legalAccepted,
          })
        ).error
      );
      throwIfClerkError((await signUp.verifications.sendEmailCode()).error);
    },
  });

  const resendCode = useMutation({
    mutationFn: async () => throwIfClerkError((await signUp.verifications.sendEmailCode()).error),
  });

  const verifyEmail = async (code: string) => {
    if (!clerk.session) {
      if (signUp.status !== 'complete') {
        throwIfClerkError((await signUp.verifications.verifyEmailCode({ code })).error);
      }
      if (signUp.status !== 'complete') {
        const pending = [...signUp.unverifiedFields, ...signUp.missingFields].join(', ');
        throw new Error(`Sign-up still needs: ${pending}`);
      }
      throwIfClerkError((await signUp.finalize()).error);
    }

    const token = await clerk.session?.getToken();
    if (!token) throw new Error('Your session could not be started. Please try again.');
    return token;
  };

  return { start, resendCode, verifyEmail };
}
