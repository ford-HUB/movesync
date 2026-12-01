"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import { fieldAria, FormField } from "@/components/shared/form-field";
import { IconInput } from "@/components/shared/icon-input";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { errorMessage } from "@/lib/api/api-error";

import { useRequestPasswordReset } from "../hooks/use-password-reset";
import { forgotPasswordSchema, type ForgotPasswordValues } from "../schemas/auth-schemas";
import { AuthAlert } from "./auth-alert";
import { AuthHeading } from "./auth-heading";

export function ForgotPasswordView() {
  const router = useRouter();
  const request = useRequestPasswordReset();
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const submit = form.handleSubmit(({ email }) =>
    request.mutate(email, { onSuccess: () => router.push(`${ROUTES.resetPassword}?sent=1`) }),
  );

  const emailError = form.formState.errors.email?.message;

  return (
    <>
      <AuthHeading
        title="Forgot password?"
        description="Enter your administrator email and we'll send a 6-digit code to reset your password."
      />
      {request.error ? <AuthAlert tone="error">{errorMessage(request.error)}</AuthAlert> : null}

      <form onSubmit={submit} noValidate className="grid gap-4">
        <FormField id="email" label="Email address" error={emailError} hideLabel>
          <IconInput
            {...fieldAria("email", emailError)}
            icon={Mail}
            type="email"
            autoComplete="username"
            placeholder="admin@movesync.ph"
            autoFocus
            {...form.register("email")}
          />
        </FormField>

        <Button type="submit" size="lg" disabled={request.isPending}>
          {request.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {request.isPending ? "Sending code…" : "Send reset code"}
        </Button>
      </form>

      <Button asChild variant="link" className="mt-6 self-center">
        <Link href={ROUTES.signIn}>
          <ArrowLeft aria-hidden />
          Back to sign in
        </Link>
      </Button>
    </>
  );
}
