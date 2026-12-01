import { router } from 'expo-router';
import { LockIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { FormInput } from '@/components/shared/form-input';
import { StepIndicator } from '@/components/shared/step-indicator';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useAccountSignUp } from '@/hooks/use-account-sign-up';
import { useZodForm } from '@/hooks/use-zod-form';
import { useRegistrationStore } from '@/store/registration-store';
import { PASSWORD_MIN_LENGTH, passwordSchema } from '@/validators/auth-schema';

export function CreatePasswordPage({ role }: { role: 'commuter' | 'driver' }) {
  const draft = useRegistrationStore((s) => s[role]);
  const { start } = useAccountSignUp();
  const form = useZodForm(passwordSchema, { password: '', confirmPassword: '', acceptTerms: false });

  const next = form.handleSubmit((values) =>
    start.mutate(
      {
        email: draft.email ?? '',
        username: draft.username ?? '',
        password: values.password,
        legalAccepted: values.acceptTerms,
      },
      { onSuccess: () => router.push(role === 'driver' ? ROUTES.driverRegVerify : ROUTES.commuterVerify) }
    )
  );

  return (
    <AuthScreen
      footer={
        <Button onPress={next} disabled={start.isPending}>
          <Text>{start.isPending ? 'Sending code…' : 'Next'}</Text>
        </Button>
      }>
      <View className="gap-6">
        <StepIndicator total={3} current={role === 'driver' ? 1 : 2} />
        <AuthTitle title="Create Password" subtitle={`Use at least ${PASSWORD_MIN_LENGTH} characters to keep your account safe.`} />
        <View className="gap-3">
          <FormInput
            icon={LockIcon}
            placeholder="Password"
            secureToggle
            value={form.values.password}
            onChangeText={(v) => form.setValue('password', v)}
            error={form.errors.password}
            textContentType="newPassword"
            autoComplete="new-password"
          />
          <FormInput
            icon={LockIcon}
            placeholder="Confirm Password"
            secureToggle
            value={form.values.confirmPassword}
            onChangeText={(v) => form.setValue('confirmPassword', v)}
            error={form.errors.confirmPassword}
            textContentType="newPassword"
          />
          <Pressable
            onPress={() => form.setValue('acceptTerms', !form.values.acceptTerms)}
            className="flex-row items-start gap-3 py-2"
            accessibilityRole="checkbox"
            aria-checked={form.values.acceptTerms}>
            <Checkbox
              checked={form.values.acceptTerms}
              onCheckedChange={(v) => form.setValue('acceptTerms', v)}
              className="mt-0.5"
            />
            <Text className="flex-1 text-sm leading-5">
              I agree to the <Text className="text-sm font-semibold text-primary-strong">Terms of Service</Text>{' '}
              and <Text className="text-sm font-semibold text-primary-strong">Privacy Policy</Text>.
            </Text>
          </Pressable>
          {!!form.errors.acceptTerms && (
            <Text className="text-xs text-destructive-strong">{form.errors.acceptTerms}</Text>
          )}
          {!!start.error && <Text className="text-xs text-destructive-strong">{start.error.message}</Text>}
        </View>
      </View>
    </AuthScreen>
  );
}
