import { useClerk, useSignUp } from '@clerk/expo';
import { useMutation } from '@tanstack/react-query';

import { useAccountSignUp } from '@/hooks/use-account-sign-up';
import { throwIfClerkError } from '@/lib/clerk-error';
import { toIsoDate, toPhE164 } from '@/lib/registration-format';
import { authService } from '@/services/auth-service';
import type { Gender, RegisterCommuterInput } from '@/types/user';

type CommuterDraft = {
  fullName?: string;
  phone?: string;
  birthDate?: string;
  gender?: string;
};

const GENDER_BY_LABEL: Record<string, Gender> = {
  Male: 'male',
  Female: 'female',
  'Prefer not to say': 'prefer_not_to_say',
};

function toRegisterInput(draft: CommuterDraft): RegisterCommuterInput {
  return {
    fullName: draft.fullName ?? '',
    birthDate: toIsoDate(draft.birthDate ?? ''),
    gender: GENDER_BY_LABEL[draft.gender ?? ''] ?? 'prefer_not_to_say',
    ...(draft.phone ? { phone: toPhE164(draft.phone) } : {}),
  };
}

export function useCommuterSignUp() {
  const account = useAccountSignUp();

  const verify = useMutation({
    mutationFn: async ({ code, draft }: { code: string; draft: CommuterDraft }) =>
      authService.registerCommuter(toRegisterInput(draft), await account.verifyEmail(code)),
  });

  return { start: account.start, resendCode: account.resendCode, verify };
}

export function useCompleteSsoSignUp() {
  const clerk = useClerk();
  const { signUp } = useSignUp();

  return useMutation({
    mutationFn: async ({ username, draft }: { username: string; draft: CommuterDraft }) => {
      if (!clerk.session) {
        if (signUp.missingFields.includes('username')) {
          throwIfClerkError((await signUp.update({ username })).error);
        }
        if (signUp.status !== 'complete') {
          const pending = [...signUp.unverifiedFields, ...signUp.missingFields].join(', ');
          throw new Error(`Sign-up still needs: ${pending}`);
        }
        throwIfClerkError((await signUp.finalize()).error);
      }

      const token = await clerk.session?.getToken();
      if (!token) throw new Error('Your session could not be started. Please try again.');
      return authService.registerCommuter(toRegisterInput(draft), token);
    },
  });
}
