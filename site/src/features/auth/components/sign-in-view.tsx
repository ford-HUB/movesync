"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { fieldAria, FormField } from "@/components/shared/form-field";
import { IconInput, PasswordInput } from "@/components/shared/icon-input";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { errorMessage } from "@/lib/api/api-error";
import { safeRedirect } from "@/lib/safe-redirect";

import { useAdminSignIn, type VerificationMethod } from "../hooks/use-admin-sign-in";
import { signInSchema, type SignInValues } from "../schemas/auth-schemas";
import { AuthAlert } from "./auth-alert";
import { AuthHeading } from "./auth-heading";
import { VerificationCodeForm } from "./verification-code-form";

const REASONS: Record<string, { tone: "error" | "success" | "info"; message: string }> = {
  "session-expired": { tone: "info", message: "Your session has ended. Sign in again to continue." },
  "not-authorized": {
    tone: "error",
    message: "This account doesn't have administrator access. Sign in with an administrator account.",
  },
  suspended: { tone: "error", message: "This administrator account is suspended. Contact the system owner." },
  "password-reset": { tone: "success", message: "Your password was updated. Sign in with your new password." },
  "signed-out": { tone: "success", message: "You've signed out." },
};

export function SignInView() {
  const router = useRouter();
  const params = useSearchParams();
  const signIn = useAdminSignIn();
  const [verification, setVerification] = useState<VerificationMethod | null>(null);
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const goToPortal = () => router.replace(safeRedirect(params.get("redirect_url")));

  const submit = form.handleSubmit((values) =>
    signIn.mutate(values, {
      onSuccess: (outcome) => {
        if (outcome.kind === "signed-in") goToPortal();
        else setVerification(outcome.method);
      },
      onError: () => form.resetField("password"),
    }),
  );

  if (verification) {
    return (
      <VerificationCodeForm
        method={verification}
        onVerified={goToPortal}
        onCancel={() => {
          setVerification(null);
          signIn.reset();
        }}
      />
    );
  }

  const reason = REASONS[params.get("reason") ?? ""];
  const { errors } = form.formState;

  return (
    <>
      <AuthHeading title="Admin Sign In" description="Access the MoveSync administrator portal." />
      {signIn.error ? (
        <AuthAlert tone="error">{errorMessage(signIn.error)}</AuthAlert>
      ) : reason ? (
        <AuthAlert tone={reason.tone}>{reason.message}</AuthAlert>
      ) : null}

      <form onSubmit={submit} noValidate className="grid gap-4">
        <FormField id="email" label="Email address" error={errors.email?.message} hideLabel>
          <IconInput
            {...fieldAria("email", errors.email?.message)}
            icon={Mail}
            type="email"
            autoComplete="username"
            placeholder="admin@movesync.ph"
            autoFocus
            {...form.register("email")}
          />
        </FormField>

        <FormField id="password" label="Password" error={errors.password?.message} hideLabel>
          <PasswordInput
            {...fieldAria("password", errors.password?.message)}
            icon={Lock}
            autoComplete="current-password"
            placeholder="Enter your password"
            {...form.register("password")}
          />
        </FormField>

        <div className="-mt-1 flex justify-end">
          <Link href={ROUTES.forgotPassword} className="text-sm font-semibold text-primary-strong hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" disabled={signIn.isPending}>
          {signIn.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {signIn.isPending ? "Signing in…" : "Sign In"}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        For authorized MoveSync administrators only. Accounts are provisioned by the system owner.
      </p>
    </>
  );
}
