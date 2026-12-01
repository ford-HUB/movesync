import { useClerk, useSignIn } from "@clerk/nextjs";
import { useMutation } from "@tanstack/react-query";

import { throwIfClerkError } from "@/lib/clerk-error";

import type { ResetPasswordValues } from "../schemas/auth-schemas";

type ClerkErrorWithCode = { code?: string; errors?: { code?: string }[] } | null;

const isUnknownIdentifier = (error: ClerkErrorWithCode) =>
  (error?.errors?.[0]?.code ?? error?.code) === "form_identifier_not_found";

export type ResetOutcome = "signed-in" | "sign-in-required";

export function useRequestPasswordReset() {
  const clerk = useClerk();
  const { signIn } = useSignIn();

  return useMutation({
    mutationFn: async (email: string) => {
      if (clerk.session) await clerk.signOut();

      const created = await signIn.create({ identifier: email });
      if (isUnknownIdentifier(created.error as ClerkErrorWithCode)) {
        throw new Error("We couldn't find an administrator account with that email.");
      }
      throwIfClerkError(created.error);

      throwIfClerkError((await signIn.resetPasswordEmailCode.sendCode()).error);
    },
  });
}

export function usePasswordReset() {
  const { signIn } = useSignIn();

  const reset = useMutation({
    mutationFn: async ({ code, password }: ResetPasswordValues): Promise<ResetOutcome> => {
      if (signIn.status !== "needs_new_password") {
        const verified = await signIn.resetPasswordEmailCode.verifyCode({ code });
        if (verified.error && !signIn.identifier) {
          throw new Error("That code is incorrect or has expired. Request a new one.");
        }
        throwIfClerkError(verified.error);
      }

      throwIfClerkError((await signIn.resetPasswordEmailCode.submitPassword({ password, signOutOfOtherSessions: true })).error);

      if (signIn.status !== "complete") return "sign-in-required";
      throwIfClerkError((await signIn.finalize()).error);
      return "signed-in";
    },
  });

  const resend = useMutation({
    mutationFn: async () => throwIfClerkError((await signIn.resetPasswordEmailCode.sendCode()).error),
  });

  return { reset, resend, identifier: signIn.identifier, status: signIn.status };
}
