import { useUser } from '@clerk/expo';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { LockIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';

import { FormInput } from '@/components/shared/form-input';
import { InfoCallout } from '@/components/shared/info-callout';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useZodForm } from '@/hooks/use-zod-form';
import { clerkErrorMessage } from '@/lib/clerk-error';
import { useAuthStore } from '@/store/auth-store';
import { changePasswordSchema } from '@/validators/account-schema';

const PLACEHOLDER_CURRENT = '__no_password_yet__';

const errorCode = (error: unknown) =>
  (error as { errors?: { code?: string }[] } | null)?.errors?.[0]?.code ?? '';

export function ChangePasswordPage() {
  const { user, isLoaded } = useUser();
  const role = useAuthStore((s) => s.session?.role);
  const settingsRoute = role === 'driver' ? ROUTES.driverSettings : ROUTES.commuterSettings;
  const hasPassword = user?.passwordEnabled ?? true;
  const form = useZodForm(changePasswordSchema, {
    currentPassword: hasPassword ? '' : PLACEHOLDER_CURRENT,
    newPassword: '',
    confirmPassword: '',
  });

  const needsPlaceholder = isLoaded && !hasPassword && form.values.currentPassword !== PLACEHOLDER_CURRENT;
  const { setValue } = form;
  useEffect(() => {
    if (needsPlaceholder) setValue('currentPassword', PLACEHOLDER_CURRENT);
  }, [needsPlaceholder, setValue]);

  const save = useMutation({
    mutationFn: async ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) => {
      if (!user) throw new Error('Your account is still loading. Try again in a moment.');
      await user.updatePassword(
        hasPassword
          ? { currentPassword, newPassword, signOutOfOtherSessions: true }
          : { newPassword, signOutOfOtherSessions: true }
      );
    },
    onSuccess: () => (router.canGoBack() ? router.back() : router.replace(settingsRoute)),
    onError: (error) => {
      const message = clerkErrorMessage(error);
      if (/current|incorrect/i.test(errorCode(error) + message)) {
        form.setErrors({ currentPassword: 'Your current password is incorrect' });
      } else {
        form.setErrors({ newPassword: message });
      }
    },
  });

  return (
    <Screen
      header={<ScreenHeader title={hasPassword ? 'Change Password' : 'Set a Password'} />}
      footer={
        <Button
          disabled={!isLoaded || save.isPending}
          onPress={form.handleSubmit((values) =>
            save.mutate({ currentPassword: values.currentPassword, newPassword: values.newPassword })
          )}>
          <Text>{save.isPending ? 'Saving…' : hasPassword ? 'Update Password' : 'Set Password'}</Text>
        </Button>
      }>
      <View className="gap-3 pt-2">
        {hasPassword ? (
          <FormInput
            icon={LockIcon}
            label="Current Password"
            placeholder="Enter your current password"
            secureToggle
            autoCapitalize="none"
            value={form.values.currentPassword}
            onChangeText={(v) => form.setValue('currentPassword', v)}
            error={form.errors.currentPassword}
          />
        ) : (
          <InfoCallout title="No password yet">
            You signed up with Google. Set a password to also sign in with your email and password.
          </InfoCallout>
        )}
        <FormInput
          icon={LockIcon}
          label="New Password"
          placeholder="Enter a new password"
          secureToggle
          autoCapitalize="none"
          value={form.values.newPassword}
          onChangeText={(v) => form.setValue('newPassword', v)}
          error={form.errors.newPassword}
        />
        <FormInput
          icon={LockIcon}
          label="Confirm New Password"
          placeholder="Re-enter the new password"
          secureToggle
          autoCapitalize="none"
          value={form.values.confirmPassword}
          onChangeText={(v) => form.setValue('confirmPassword', v)}
          error={form.errors.confirmPassword}
        />
        <Text variant="muted" className="text-xs">
          Changing your password signs you out on your other devices.
        </Text>
      </View>
    </Screen>
  );
}
