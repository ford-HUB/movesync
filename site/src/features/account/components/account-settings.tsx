"use client";

import { useUser } from "@clerk/nextjs";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { fieldAria, FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCurrentAdmin } from "@/features/auth/components/admin-gate";
import { adminSessionKey } from "@/features/auth/hooks/use-admin-session";
import { adminProfileSchema } from "@/features/auth/schemas/auth-schemas";
import { apiRequest } from "@/lib/api/api-client";
import { applyServerErrors, errorMessage } from "@/lib/api/api-error";
import { clerkErrorMessage } from "@/lib/clerk-error";

const profileSchema = z.object({ fullName: z.string().trim().min(2, "Enter your full name").max(100) });

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z.string().min(8, "Use at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((values) => values.newPassword === values.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });

export function AccountSettings() {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <ProfileCard />
      <PasswordCard />
    </div>
  );
}

function ProfileCard() {
  const admin = useCurrentAdmin();
  const queryClient = useQueryClient();
  const form = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), defaultValues: { fullName: admin.fullName } });
  const save = useMutation({
    mutationFn: (values: z.infer<typeof profileSchema>) =>
      apiRequest(adminProfileSchema, { method: "PATCH", url: "/admins/me", data: values }),
    onSuccess: (profile) => {
      queryClient.setQueryData(adminSessionKey, profile);
      form.reset({ fullName: profile.fullName });
      toast.success("Profile updated");
    },
    onError: (error) => {
      if (!applyServerErrors(error, form.setError, ["fullName"] as const)) toast.error(errorMessage(error));
    },
  });
  const error = form.formState.errors.fullName?.message;

  return (
    <Card className="gap-4 p-5">
      <div>
        <h2 className="text-base font-semibold">Your profile</h2>
        <p className="text-sm text-muted-foreground">Shown in the header and in application and trip histories.</p>
      </div>
      <form className="grid gap-4" noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))}>
        <FormField id="admin-name" label="Full name" error={error}>
          <Input {...fieldAria("admin-name", error)} {...form.register("fullName")} />
        </FormField>
        <FormField id="admin-email" label="Email" hint="Sign-in email is managed by the account owner in Clerk.">
          <Input id="admin-email" value={admin.email ?? ""} disabled />
        </FormField>
        <div>
          <Button type="submit" disabled={!form.formState.isDirty || save.isPending}>
            {save.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
            Save profile
          </Button>
        </div>
      </form>
    </Card>
  );
}

function PasswordCard() {
  const { user } = useUser();
  const form = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const change = useMutation({
    mutationFn: async ({ currentPassword, newPassword }: z.infer<typeof passwordSchema>) => {
      if (!user) throw new Error("Your session is still loading. Try again in a moment.");
      await user.updatePassword({ currentPassword, newPassword, signOutOfOtherSessions: true });
    },
    onSuccess: () => {
      form.reset();
      toast.success("Password changed. Other devices were signed out.");
    },
    onError: (error) => toast.error(clerkErrorMessage(error)),
  });
  const errors = form.formState.errors;

  return (
    <Card className="gap-4 p-5">
      <div>
        <h2 className="text-base font-semibold">Password</h2>
        <p className="text-sm text-muted-foreground">Changing your password signs you out on other devices.</p>
      </div>
      <form className="grid gap-4" noValidate onSubmit={form.handleSubmit((values) => change.mutate(values))}>
        <FormField id="current-password" label="Current password" error={errors.currentPassword?.message}>
          <Input type="password" autoComplete="current-password" {...fieldAria("current-password", errors.currentPassword?.message)} {...form.register("currentPassword")} />
        </FormField>
        <FormField id="new-password" label="New password" error={errors.newPassword?.message}>
          <Input type="password" autoComplete="new-password" {...fieldAria("new-password", errors.newPassword?.message)} {...form.register("newPassword")} />
        </FormField>
        <FormField id="confirm-password" label="Confirm new password" error={errors.confirmPassword?.message}>
          <Input type="password" autoComplete="new-password" {...fieldAria("confirm-password", errors.confirmPassword?.message)} {...form.register("confirmPassword")} />
        </FormField>
        <div>
          <Button type="submit" disabled={change.isPending}>
            {change.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
            Change password
          </Button>
        </div>
      </form>
    </Card>
  );
}
