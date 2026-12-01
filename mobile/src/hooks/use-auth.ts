import { useClerk, useSignIn } from '@clerk/expo';
import { useMutation } from '@tanstack/react-query';

import { throwIfClerkError } from '@/lib/clerk-error';
import { ApiError } from '@/services/api-client';
import { authService } from '@/services/auth-service';
import type { UserRole } from '@/types/user';

type SignedInAccount = { userId: string; role: UserRole | null };

export type PasswordSignInOutcome = ({ kind: 'signed-in' } & SignedInAccount) | { kind: 'needs-device-code' };

async function resolveAccount(clerk: ReturnType<typeof useClerk>): Promise<SignedInAccount> {
  const userId = clerk.session?.user.id ?? '';
  const token = await clerk.session?.getToken();
  if (!token) throw new Error('Your session could not be started. Please try again.');
  try {
    const me = await authService.getMe(token);
    if (me.role === 'admin') {
      await clerk.signOut();
      throw new Error('Administrator accounts sign in on the MoveSync web portal.');
    }
    return { userId, role: me.role };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { userId, role: null };
    throw error;
  }
}

export function usePasswordSignIn() {
  const clerk = useClerk();
  const { signIn } = useSignIn();

  return useMutation({
    mutationFn: async (input: { identifier: string; password: string }): Promise<PasswordSignInOutcome> => {
      if (clerk.session) await clerk.signOut();
      throwIfClerkError((await signIn.password(input)).error);

      if (signIn.status === 'needs_client_trust' || signIn.status === 'needs_second_factor') {
        throwIfClerkError((await signIn.mfa.sendEmailCode()).error);
        return { kind: 'needs-device-code' };
      }
      if (signIn.status !== 'complete') throw new Error('This sign-in needs a step the app does not support yet.');

      throwIfClerkError((await signIn.finalize()).error);
      return { kind: 'signed-in', ...(await resolveAccount(clerk)) };
    },
  });
}

export function useDeviceCodeVerification() {
  const clerk = useClerk();
  const { signIn } = useSignIn();

  const verify = useMutation({
    mutationFn: async (code: string) => {
      throwIfClerkError((await signIn.mfa.verifyEmailCode({ code })).error);
      if (signIn.status !== 'complete') throw new Error('Invalid code. Please try again.');
      throwIfClerkError((await signIn.finalize()).error);
      return resolveAccount(clerk);
    },
  });

  const resend = useMutation({
    mutationFn: async () => throwIfClerkError((await signIn.mfa.sendEmailCode()).error),
  });

  return { verify, resend, identifier: signIn.identifier };
}

export function usePasswordReset() {
  const { signIn } = useSignIn();
  return useMutation({
    mutationFn: async (email: string) => {
      const created = await signIn.create({ identifier: email });
      if (!created.error) throwIfClerkError((await signIn.resetPasswordEmailCode.sendCode()).error);
      return { email };
    },
  });
}

export function useCompletePasswordReset() {
  const clerk = useClerk();
  const { signIn } = useSignIn();

  const complete = useMutation({
    mutationFn: async ({ code, password }: { code: string; password: string }) => {
      if (signIn.status !== 'needs_new_password') {
        throwIfClerkError((await signIn.resetPasswordEmailCode.verifyCode({ code })).error);
      }
      throwIfClerkError(
        (await signIn.resetPasswordEmailCode.submitPassword({ password, signOutOfOtherSessions: true })).error
      );
      if (signIn.status === 'complete') {
        throwIfClerkError((await signIn.finalize()).error);
        await clerk.signOut();
      }
    },
  });

  const resend = useMutation({
    mutationFn: async () => throwIfClerkError((await signIn.resetPasswordEmailCode.sendCode()).error),
  });

  return { complete, resend };
}
