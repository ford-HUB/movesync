"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { fieldAria, FormField } from "@/components/shared/form-field";
import { IconInput } from "@/components/shared/icon-input";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/api-error";

import { useSignInVerification, type VerificationMethod } from "../hooks/use-admin-sign-in";
import { verificationCodeSchema, type VerificationCodeValues } from "../schemas/auth-schemas";
import { AuthAlert } from "./auth-alert";
import { AuthHeading } from "./auth-heading";

const RESEND_COOLDOWN_SECONDS = 30;

type Props = { method: VerificationMethod; onVerified: () => void; onCancel: () => void };

export function VerificationCodeForm({ method, onVerified, onCancel }: Props) {
  const { verify, resend, identifier } = useSignInVerification(method);
  const [cooldown, setCooldown] = useState(method === "email_code" ? RESEND_COOLDOWN_SECONDS : 0);
  const [resent, setResent] = useState(false);
  const form = useForm<VerificationCodeValues>({
    resolver: zodResolver(verificationCodeSchema),
    defaultValues: { code: "" },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const submit = form.handleSubmit(({ code }) => verify.mutate(code, { onSuccess: onVerified }));

  const handleResend = () =>
    resend.mutate(undefined, {
      onSuccess: () => {
        setResent(true);
        setCooldown(RESEND_COOLDOWN_SECONDS);
      },
    });

  const codeError = form.formState.errors.code?.message;
  const failure = verify.error ?? resend.error;

  return (
    <>
      <AuthHeading
        title={method === "totp" ? "Two-step verification" : "Verify it's you"}
        description={
          method === "totp" ? (
            "Enter the 6-digit code from your authenticator app."
          ) : (
            <>
              We sent a 6-digit code to <span className="font-medium text-foreground">{identifier ?? "your email"}</span> because
              this device is new.
            </>
          )
        }
      />
      {failure ? <AuthAlert tone="error">{errorMessage(failure)}</AuthAlert> : null}
      {resent && !failure ? <AuthAlert tone="success">A new code is on its way.</AuthAlert> : null}

      <form onSubmit={submit} noValidate className="grid gap-4">
        <FormField id="code" label="Verification code" error={codeError} hideLabel>
          <IconInput
            {...fieldAria("code", codeError)}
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

        <Button type="submit" size="lg" disabled={verify.isPending}>
          {verify.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {verify.isPending ? "Verifying…" : "Verify and sign in"}
        </Button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
        <Button type="button" variant="link" onClick={onCancel}>
          Use a different account
        </Button>
        {method === "email_code" ? (
          <Button type="button" variant="link" onClick={handleResend} disabled={cooldown > 0 || resend.isPending}>
            {cooldown > 0 ? `Resend code (0:${String(cooldown).padStart(2, "0")})` : "Resend code"}
          </Button>
        ) : null}
      </div>
    </>
  );
}
