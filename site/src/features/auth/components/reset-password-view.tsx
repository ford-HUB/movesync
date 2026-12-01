"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, KeyRound, Loader2, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { fieldAria, FormField } from "@/components/shared/form-field";
import { IconInput, PasswordInput } from "@/components/shared/icon-input";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { errorMessage } from "@/lib/api/api-error";

import { usePasswordReset } from "../hooks/use-password-reset";
import { resetPasswordSchema, type ResetPasswordValues } from "../schemas/auth-schemas";
import { AuthAlert } from "./auth-alert";
import { AuthHeading } from "./auth-heading";

const RESEND_COOLDOWN_SECONDS = 30;

export function ResetPasswordView() {
  const router = useRouter();
  const params = useSearchParams();
  const { reset, resend, identifier, status } = usePasswordReset();
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { code: "", password: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const hasFlow = Boolean(identifier) || params.get("sent") === "1";
  const codeVerified = status === "needs_new_password";

  if (!hasFlow) {
    return (
      <>
        <AuthHeading title="Reset password" description="This reset link isn't active. Request a new code to continue." />
        <Button asChild size="lg">
          <Link href={ROUTES.forgotPassword}>Request a reset code</Link>
        </Button>
      </>
    );
  }

  const submit = form.handleSubmit((values) =>
    reset.mutate(values, {
      onSuccess: (outcome) => {
        if (outcome === "signed-in") {
          toast.success("Password updated");
          router.replace(ROUTES.dashboard);
        } else {
          router.replace(`${ROUTES.signIn}?reason=password-reset`);
        }
      },
    }),
  );

  const { errors } = form.formState;
  const failure = reset.error ?? resend.error;

  return (
    <>
      <AuthHeading
        title="Reset password"
        description={
          <>
            If an administrator account exists for{" "}
            <span className="font-medium text-foreground">{identifier ?? "that email"}</span>, we sent it a 6-digit code.
            Enter it below with your new password.
          </>
        }
      />
      {failure ? <AuthAlert tone="error">{errorMessage(failure)}</AuthAlert> : null}
      {resend.isSuccess && !failure ? <AuthAlert tone="success">A new code is on its way.</AuthAlert> : null}

      <form onSubmit={submit} noValidate className="grid gap-4">
        {codeVerified ? null : (
          <FormField id="code" label="Reset code" error={errors.code?.message} hideLabel>
            <IconInput
              {...fieldAria("code", errors.code?.message)}
              icon={KeyRound}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="6-digit code"
              autoFocus
              className="tracking-[0.3em] placeholder:tracking-normal"
              {...form.register("code")}
            />
          </FormField>
        )}

        <FormField
          id="password"
          label="New password"
          error={errors.password?.message}
          hint="At least 8 characters with a letter and a number."
          hideLabel
        >
          <PasswordInput
            {...fieldAria("password", errors.password?.message)}
            icon={Lock}
            autoComplete="new-password"
            placeholder="New password"
            {...form.register("password")}
          />
        </FormField>

        <FormField id="confirmPassword" label="Confirm new password" error={errors.confirmPassword?.message} hideLabel>
          <PasswordInput
            {...fieldAria("confirmPassword", errors.confirmPassword?.message)}
            icon={Lock}
            autoComplete="new-password"
            placeholder="Confirm new password"
            {...form.register("confirmPassword")}
          />
        </FormField>

        <Button type="submit" size="lg" disabled={reset.isPending}>
          {reset.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {reset.isPending ? "Updating password…" : "Update password"}
        </Button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
        <Button asChild variant="link">
          <Link href={ROUTES.signIn}>
            <ArrowLeft aria-hidden />
            Back to sign in
          </Link>
        </Button>
        {codeVerified ? null : (
          <Button
            type="button"
            variant="link"
            disabled={cooldown > 0 || resend.isPending || !identifier}
            onClick={() => resend.mutate(undefined, { onSuccess: () => setCooldown(RESEND_COOLDOWN_SECONDS) })}
          >
            {cooldown > 0 ? `Resend code (0:${String(cooldown).padStart(2, "0")})` : "Resend code"}
          </Button>
        )}
      </div>
    </>
  );
}
