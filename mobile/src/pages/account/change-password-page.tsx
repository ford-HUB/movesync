import { router } from 'expo-router';
import { LockIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { FormInput } from '@/components/shared/form-input';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useZodForm } from '@/hooks/use-zod-form';
import { changePasswordSchema } from '@/validators/account-schema';

/** Change Password — not on the boards; composed from the form patterns. Mock save. */
export function ChangePasswordPage() {
  const form = useZodForm(changePasswordSchema, {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  return (
    <Screen
      header={<ScreenHeader title="Change Password" />}
      footer={
        <Button onPress={form.handleSubmit(() => router.back())}>
          <Text>Update Password</Text>
        </Button>
      }>
      <View className="gap-3 pt-2">
        <FormInput
          icon={LockIcon}
          placeholder="Current Password"
          secureToggle
          value={form.values.currentPassword}
          onChangeText={(v) => form.setValue('currentPassword', v)}
          error={form.errors.currentPassword}
        />
        <FormInput
          icon={LockIcon}
          placeholder="New Password"
          secureToggle
          value={form.values.newPassword}
          onChangeText={(v) => form.setValue('newPassword', v)}
          error={form.errors.newPassword}
        />
        <FormInput
          icon={LockIcon}
          placeholder="Confirm New Password"
          secureToggle
          value={form.values.confirmPassword}
          onChangeText={(v) => form.setValue('confirmPassword', v)}
          error={form.errors.confirmPassword}
        />
      </View>
    </Screen>
  );
}
