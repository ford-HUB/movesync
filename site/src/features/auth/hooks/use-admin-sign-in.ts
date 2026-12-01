import { useClerk, useSignIn } from "@clerk/nextjs";
import { useMutation } from "@tanstack/react-query";

import { throwIfClerkError } from "@/lib/clerk-error";

import type { SignInValues } from "../schemas/auth-schemas";

type SignInResource = ReturnType<typeof useSignIn>["signIn"];

export type VerificationMethod = "email_code" | "totp";

export type SignInOutcome = { kind: "signed-in" } | { kind: "needs-verification"; method: VerificationMethod };

async function finalize(signIn: SignInResource): Promise<SignInOutcome> {
  throwIfClerkError((await signIn.finalize()).error);
  return { kind: "signed-in" };
}

async function continueSignIn(signIn: SignInResource): Promise<SignInOutcome> {
  if (signIn.status === "complete") return finalize(signIn);

  const strategies = signIn.supportedSecondFactors.map((factor) => factor.strategy);

  if (signIn.status === "needs_second_factor" && strategies.includes("totp")) {
    return { kind: "needs-verification", method: "totp" };
  }

  if (
    signIn.status === "needs_client_trust" ||
    (signIn.status === "needs_second_factor" && strategies.includes("email_code"))
  ) {
    throwIfClerkError((await signIn.mfa.sendEmailCode()).error);
    return { kind: "needs-verification", method: "email_code" };
  }

  throw new Error("This account needs a sign-in step the admin portal doesn't support. Contact the system owner.");
}

export function useAdminSignIn() {
  const clerk = useClerk();
  const { signIn } = useSignIn();

  return useMutation({
    mutationFn: async ({ email, password }: SignInValues) => {
      if (clerk.session) await clerk.signOut();
      throwIfClerkError((await signIn.password({ identifier: email, password })).error);
      return continueSignIn(signIn);
    },
  });
}

export function useSignInVerification(method: VerificationMethod) {
  const { signIn } = useSignIn();

  const verify = useMutation({
    mutationFn: async (code: string) => {
      const result = method === "totp" ? await signIn.mfa.verifyTOTP({ code }) : await signIn.mfa.verifyEmailCode({ code });
      throwIfClerkError(result.error);
      if (signIn.status !== "complete") throw new Error("That code could not be verified. Try again.");
      return finalize(signIn);
    },
  });

  const resend = useMutation({
    mutationFn: async () => throwIfClerkError((await signIn.mfa.sendEmailCode()).error),
  });

  return { verify, resend, identifier: signIn.identifier };
}
